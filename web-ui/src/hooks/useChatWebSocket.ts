import { useState, useRef, useCallback, useEffect } from "react";
import { Message } from "@/components/ChatArea";
import type { RagDebug, Citation } from "@/components/RagDebugPanel";
import { useAuth } from "@clerk/nextjs";
import { API_BASE, WS_BASE } from "@/lib/api";

export function useChatWebSocket() {
  const { getToken } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [attachedDocuments, setAttachedDocuments] = useState<string[]>([]);
  const [studyGroupMode, setStudyGroupMode] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  // Track the current streaming assistant message ID so we can attach debug data
  const currentAssistantIdRef = useRef<string | null>(null);
  // Pending citations buffer (citations arrive before rag_debug sometimes)
  const pendingCitationsRef = useRef<Citation[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Cleanup chat WebSocket on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);


  const stopGeneration = useCallback(() => {
    if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
    }
    setIsGenerating(false);
  }, []);

  const clearChat = useCallback(() => {
    stopGeneration();
    setMessages([]);
    setSessionId(null);
  }, [stopGeneration]);

  const loadSession = useCallback(async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/sessions/${id}`);
      if (res.ok) {
        const data = await res.json();
        const loadedMessages = (data.messages || []).map((m: any, index: number) => ({
          id: `${id}-${index}`,
          role: m.role,
          content: m.content
        }));
        setMessages(loadedMessages);
        setSessionId(id);
      }
    } catch (e) {
      console.error("Failed to load session", e);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    setIsSpeaking(false);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const toggleDocument = useCallback((doc: string | null) => {
    if (!doc) {
      setAttachedDocuments([]);
      return;
    }
    setAttachedDocuments((prev) =>
      prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]
    );
  }, []);

  const toggleStudyGroupMode = useCallback(() => {
    setStudyGroupMode((prev) => !prev);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isGenerating) return;

    const token = await getToken();
    if (!token) return;
    const newUserMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    const assistantId = "ai-" + Date.now().toString();
    const newAssistantMsg: Message = { id: assistantId, role: "assistant", content: "" };

    currentAssistantIdRef.current = assistantId;
    pendingCitationsRef.current = [];

    setMessages((prev) => [...prev, newUserMsg, newAssistantMsg]);
    setIsGenerating(true);

    // Choose endpoint based on study group mode
    const wsEndpoint = studyGroupMode ? "/study-group/stream" : "/chat/stream";

    try {
      const ws = new WebSocket(`${WS_BASE}${wsEndpoint}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setMessages((currentMessages) => {
          const history = currentMessages
            .filter((m) => m.id !== assistantId && m.id !== newUserMsg.id)
            .map((m) => ({ role: m.role, content: m.content }));

          ws.send(
            JSON.stringify({
              question: text,
              history: history,
              session_id: sessionId,
              attached_documents: attachedDocuments,
              token: token,
            })
          );
          return currentMessages;
        });
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === "token") {
            // In study group mode, token carries the full combined response
            // In normal mode, tokens are appended incrementally
            if (studyGroupMode) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: data.content || "" }
                    : msg
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: msg.content + (data.content || "") }
                    : msg
                )
              );
            }
          } else if (data.type === "agent_message") {
            // Study group: show each agent's response as it arrives
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, content: msg.content ? msg.content + "\n\n---\n\n" + (data.content || "") : (data.content || "") }
                  : msg
              )
            );
          } else if (data.type === "citations") {
            const citations: Citation[] = data.citations || [];
            pendingCitationsRef.current = citations;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, citations }
                  : msg
              )
            );
          } else if (data.type === "rag_debug") {
            const ragDebug: RagDebug = {
              pre_rerank_count: data.pre_rerank_count,
              pre_rerank_order: data.pre_rerank_order,
              rerank_scores: data.rerank_scores,
              latency_ms: data.latency_ms,
              search_query: data.search_query,
              original_query: data.original_query,
              intent: data.intent,
            };
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, ragDebug, citations: msg.citations ?? pendingCitationsRef.current }
                  : msg
              )
            );
          } else if (data.type === "session_meta") {
            if (data.session_id) {
              setSessionId(data.session_id);
            }
          } else if (data.type === "error") {
             setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, content: msg.content + `\n\n[Error: ${data.content}]` }
                  : msg
              )
            );
            setIsGenerating(false);
            ws.close();
          } else if (data.type === "done") {
            setIsGenerating(false);
            ws.close();
          }
        } catch (e) {
          console.error("Failed to parse WS message", e);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        setIsGenerating(false);
      };

      ws.onclose = () => {
        setIsGenerating(false);
      };
    } catch (e) {
      console.error("Failed to connect to backend", e);
      setIsGenerating(false);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? { ...msg, content: "Connection to Backend failed. Is the API server running on port 8000?" }
            : msg
        )
      );
    }
  }, [isGenerating, sessionId, attachedDocuments, studyGroupMode, getToken]);

  return {
    messages,
    isGenerating,
    sendMessage,
    stopGeneration,
    clearChat,
    loadSession,
    sessionId,
    attachedDocuments,
    toggleDocument,
    isSpeaking,
    stopSpeaking,
    studyGroupMode,
    toggleStudyGroupMode,
  };
}
