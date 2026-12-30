"use client";

import { motion } from "framer-motion";
import { User, Copy, Check } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import RagDebugPanel, { RagDebug, Citation } from "@/components/RagDebugPanel";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ragDebug?: RagDebug;
  citations?: Citation[];
}

interface ChatAreaProps {
  messages: Message[];
  isGenerating: boolean;
}

export default function ChatArea({ messages, isGenerating }: ChatAreaProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const followTail = useRef(true);
  const previousLength = useRef(0);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    // New messages should be visible; do not interrupt someone reviewing older text.
    if (messages.length !== previousLength.current) {
      previousLength.current = messages.length;
      if (messages.at(-1)?.role === "user") followTail.current = true;
    }
    if (followTail.current) node.scrollTop = node.scrollHeight;
  }, [messages, isGenerating]);

  return (
    <div ref={scrollRef}
      onScroll={e => {
        const node = e.currentTarget;
        followTail.current = node.scrollHeight - node.scrollTop - node.clientHeight < 100;
      }}
      role="log" aria-label="Study conversation" aria-live="polite"
      className="flex-1 min-h-0 w-full max-w-[1040px] mx-auto overflow-y-auto px-4 sm:px-7 pt-6 pb-8 scrollbar-hide">
      <div className="space-y-6 flex flex-col">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-4 max-w-[85%]"
          >
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-chat-user border border-chat-user-border flex items-center justify-center mt-1">
              <span className="text-[10px] text-chat-link font-semibold">CB</span>
            </div>
            
            <div className="glass-panel px-5 py-3.5 rounded-2xl rounded-tl-sm self-start flex items-center gap-1.5 h-12">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0 }}
                className="w-1.5 h-1.5 rounded-full bg-primary"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0.2 }}
                className="w-1.5 h-1.5 rounded-full bg-chat-success"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0.4 }}
                className="w-1.5 h-1.5 rounded-full bg-chat-info"
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  // Detect study group agent messages
  const isProfessorMsg = !isUser && message.content.includes("🎓 **Professor**");
  const isPeerMsg = !isUser && message.content.includes("🙋 **Peer**");
  const isStudyGroupMsg = isProfessorMsg || isPeerMsg;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine avatar style based on message type
  const getAvatarStyle = () => {
    if (isStudyGroupMsg) {
      return "bg-secondary border border-border";
    }
    return "bg-chat-user border border-chat-user-border";
  };

  const getAvatarLabel = () => {
    if (isStudyGroupMsg) return "SG";
    return "CB";
  };

  const getAvatarTextColor = () => {
    if (isStudyGroupMsg) return "text-chat-info";
    return "text-chat-link";
  };

  return (
    <div className="w-full">
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={cn(
        "flex items-start gap-2.5 sm:gap-4 w-full",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className={cn("flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1", getAvatarStyle())}>
          <span className={cn("text-[10px] font-semibold", getAvatarTextColor())}>{getAvatarLabel()}</span>
        </div>
      )}

      <div className="group relative min-w-0 max-w-[calc(100%-3rem)] md:max-w-[80%]">
        <div
          className={cn(
            "px-4 sm:px-5 py-3.5 text-[15px] leading-relaxed",
            isUser
              ? "rounded-2xl rounded-tr-sm bg-chat-user text-chat-user-foreground border border-chat-user-border whitespace-pre-wrap break-words"
              : "rounded-2xl rounded-tl-sm bg-card text-card-foreground border border-border shadow-sm"
          )}
        >
          {isUser ? (
            message.content
          ) : (
            <div className="prose chat-markdown prose-sm md:prose-base max-w-none break-words prose-p:leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Copy button appears on hover */}
        <div
          className={cn(
            "absolute top-2 transition-opacity duration-200 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
            isUser ? "-left-8 sm:-left-10" : "-right-8 sm:-right-10"
          )}
        >
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg bg-card hover:bg-muted border border-border text-muted-foreground hover:text-foreground transition-all shadow-md"
            title="Copy"
          >
            {copied ? <Check size={14} className="text-chat-success" /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center mt-1 border border-chat-user-border">
          <span className="text-[10px] font-bold text-primary-foreground">S</span>
        </div>
      )}
    </motion.div>

    {!isUser && !message.ragDebug && !!message.citations?.length && (
      <ul className="ml-12 mt-2 space-y-1 text-xs text-muted-foreground" aria-label="Sources">
        {message.citations.map((citation, i) => (
          <li key={i} className="break-words"><span className="font-medium text-chat-link">Source:</span> {citation.source}{citation.page > 0 ? ` · p. ${citation.page}` : ""}</li>
        ))}
      </ul>
    )}
    {/* RAG Debug Panel — only shown for assistant messages that have debug data */}
    {!isUser && message.ragDebug && (
      <div className="pl-12 mt-1">
        <RagDebugPanel debug={message.ragDebug} citations={message.citations ?? []} />
      </div>
    )}
    </div>
  );
}
