"use client";

import { useState, useCallback, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import WorkspaceContext from "@/components/WorkspaceContext";
import DocumentModal from "@/components/DocumentModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Menu, FileText, Download, Clock3, ChevronRight, GraduationCap, Sparkles } from "lucide-react";
import Hero from "@/components/Hero";
import ChatArea, { type Message } from "@/components/ChatArea";
import { useVisualPreview } from "@/components/VisualPreviewProvider";
import { previewMessages } from "@/lib/visual-preview-chat";
import InputBar from "@/components/InputBar";
import HistoryModal from "@/components/HistoryModal";
import Dashboard from "@/components/Dashboard";
import FlashcardView from "@/components/FlashcardView";
import DiagnosticQuiz from "@/components/DiagnosticQuiz";
import LearningPath from "@/components/LearningPath";
import ParentView from "@/components/ParentView";
import SubjectExplorer from "@/components/SubjectExplorer";
import DemoLockModal from "@/components/DemoLockModal";
import InteractiveWhiteboard, { DrawAction } from "@/components/InteractiveWhiteboard";
import { useChatWebSocket } from "@/hooks/useChatWebSocket";
import { API_BASE } from "@/lib/api";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useUser } from "@clerk/nextjs";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-study-900" />}>
      <HomeRouter />
    </Suspense>
  );
}

function HomeRouter() {
  const preview = useVisualPreview();
  return preview ? <PreviewHome /> : <ConnectedHome />;
}

function ConnectedHome() {
  const searchParams = useSearchParams();
  const { user } = useUser();
  const chat = useChatWebSocket();
  return <HomeContent chat={chat} isDemo={searchParams.get("demo") === "true"} learnerName={user?.firstName || undefined} />;
}

function PreviewHome() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [studyGroupMode, setStudyGroupMode] = useState(false);
  const [attachedDocuments, setAttachedDocuments] = useState<string[]>([]);
  const sample = () => { setMessages(previewMessages); setAttachedDocuments(["Sample biology notes.pdf"]); };
  const clear = () => { setMessages([]); setAttachedDocuments([]); setStudyGroupMode(false); };
  const chat: ReturnType<typeof useChatWebSocket> = {
    messages, isGenerating: false, sendMessage: async () => {}, stopGeneration: () => {},
    clearChat: clear, loadSession: async () => sample(), sessionId: null,
    attachedDocuments, toggleDocument: (doc) => { if (doc === null) setAttachedDocuments([]); else setAttachedDocuments(prev => prev.includes(doc) ? prev.filter(d => d !== doc) : [...prev, doc]); },
    isSpeaking: false, stopSpeaking: () => {}, studyGroupMode,
    toggleStudyGroupMode: () => setStudyGroupMode(prev => !prev),
  };
  return <HomeContent chat={chat} isDemo={true} visualOnly={true} onPreviewSample={sample}/>;
}

function HomeContent({chat, isDemo, learnerName, visualOnly = false, onPreviewSample}: {
  chat: ReturnType<typeof useChatWebSocket>; isDemo: boolean; learnerName?: string; visualOnly?: boolean; onPreviewSample?: () => void;
}) {
  const { messages, isGenerating, sendMessage, stopGeneration, clearChat, loadSession, attachedDocuments, toggleDocument, isSpeaking, stopSpeaking, sessionId, studyGroupMode, toggleStudyGroupMode } = chat;
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [currentView, setCurrentView] = useState("chat");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [exploringSubject, setExploringSubject] = useState("");
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [showDemoLock, setShowDemoLock] = useState(false);

  const [whiteboardActions, setWhiteboardActions] = useState<DrawAction[]>([]);

  // Generate whiteboard actions only when generation finishes to avoid lag during streaming
  useEffect(() => {
    if (!studyGroupMode || isGenerating || messages.length === 0) return;

    // Efficiently find last assistant message without array copy/reverse
    let lastAssistantMsg = null;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant" && messages[i].content.length > 10) {
        lastAssistantMsg = messages[i];
        break;
      }
    }

    if (!lastAssistantMsg) return;

    const actions: DrawAction[] = [];
    const sections = lastAssistantMsg.content.split("---");

    sections.forEach((section, i) => {
      const isProfessor = section.includes("Professor");
      const agent: "Professor" | "Peer" = isProfessor ? "Professor" : "Peer";

      // Extract meaningful text (strip markdown)
      const cleanText = section.replace(/[#*🎓🙋]/g, "").trim();
      const lines = cleanText.split("\n").filter(l => l.trim().length > 5).slice(0, 3);

      // Create draw actions for this section
      const yBase = 60 + i * 180;
      const xBase = isProfessor ? 80 : 520;
      const color = isProfessor ? "#60a5fa" : "#c084fc";

      // Title circle
      actions.push({
        type: "highlight",
        x: xBase + 20,
        y: yBase,
        color,
        agent,
      });

      // Agent name
      actions.push({
        type: "add_text",
        x: xBase + 60,
        y: yBase + 8,
        text: agent,
        color,
        agent,
      });

      // Key point lines
      lines.forEach((line, li) => {
        const trimmed = line.trim().substring(0, 50);
        if (trimmed) {
          actions.push({
            type: "add_text",
            x: xBase,
            y: yBase + 50 + li * 35,
            text: `• ${trimmed}`,
            color: "#e2e8f0",
            agent,
          });
        }
      });

      // Connecting path between sections
      if (i > 0) {
        actions.push({
          type: "draw_path",
          path: [
            { x: 460, y: yBase - 60 },
            { x: 480, y: yBase - 30 },
            { x: 460, y: yBase },
          ],
          color: "#475569",
          agent,
        });
      }
    });

    setWhiteboardActions(actions);
  }, [messages, studyGroupMode, isGenerating]);

  useEffect(() => {
    if (sessionId) setRefreshTrigger(prev => prev + 1);
  }, [sessionId]);

  const handleSendMessage = useCallback((text: string) => {
    if (isDemo) {
      setShowDemoLock(true);
      return;
    }
    sendMessage(text);
  }, [sendMessage, isDemo]);

  const handleDocumentToggle = useCallback((name: string | null) => {
    if (isDemo && !visualOnly) {
      setShowDemoLock(true);
      return;
    }
    toggleDocument(name);
  }, [toggleDocument, isDemo, visualOnly]);

  const handleFileUpload = useCallback(async (files: FileList) => {
    if (isDemo) {
      setShowDemoLock(true);
      return;
    }
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }
    try {
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
      if (res.ok) {
        const data = await res.json();
        const uploadedNames = data.files || [];
        uploadedNames.forEach((name: string) => {
          if (!attachedDocuments.includes(name)) {
            toggleDocument(name);
          }
        });
      } else {
        alert("Upload failed.");
      }
    } catch {
      alert("Upload failed — is the backend running?");
    }
  }, [attachedDocuments, toggleDocument, isDemo]);

  const handleExportChat = useCallback(() => {
    if (messages.length === 0) {
      alert("No chat to export.");
      return;
    }
    const content = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}\n`).join("\n");
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-export-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [messages]);

  // Called from Hero when subject search is submitted
  const handleExploreSubject = useCallback((subject: string) => {
    setExploringSubject(subject);
    setCurrentView("subject-explore");
  }, []);

  const renderView = () => {
    switch (currentView) {
      case "dashboard":
        return (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <Dashboard isDemo={isDemo} onDemoLockTrigger={() => setShowDemoLock(true)} />
          </motion.div>
        );
      case "flashcards":
        return (
          <motion.div key="flashcards" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <FlashcardView isDemo={isDemo} onDemoLockTrigger={() => setShowDemoLock(true)} />
          </motion.div>
        );
      case "learning-path":
        return (
          <motion.div key="learning-path" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <LearningPath
              isDemo={isDemo}
              onTopicSelect={(topic, documentName) => {
                if (isDemo) { if (visualOnly) { onPreviewSample?.(); setCurrentView("chat"); } else setShowDemoLock(true); return; }
                setCurrentView("chat");
                if (documentName && !attachedDocuments.includes(documentName)) {
                  handleDocumentToggle(documentName);
                }

                // Track backend progress
                fetch(`${API_BASE}/dashboard/mastery/increment?topic_id=${encodeURIComponent(topic)}`, { method: "POST" })
                  .catch(e => console.error("Failed to increment mastery", e));

                setTimeout(() => handleSendMessage(`Teach me about: ${topic}.`), 100);
              }}
            />
          </motion.div>
        );
      case "quiz":
        return (
          <motion.div key="quiz" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <DiagnosticQuiz isDemo={isDemo} onDemoLockTrigger={() => setShowDemoLock(true)} />
          </motion.div>
        );
      case "parent":
        return (
          <motion.div key="parent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <ParentView isDemo={isDemo} onDemoLockTrigger={() => setShowDemoLock(true)} />
          </motion.div>
        );
      case "subject-explore":
        return (
          <motion.div
            key="subject-explore"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className="flex-1 w-full h-full"
          >
            <SubjectExplorer
              subject={exploringSubject}
              onBack={() => { clearChat(); setCurrentView("chat"); }}
              onStartLearning={(subject, focus) => {
                setCurrentView("chat");
                setTimeout(() => {
                  handleSendMessage(`I want to study ${subject} with a focus on "${focus}". Give me a comprehensive introduction and guide me through the key concepts step by step.`);
                }, 100);
              }}
              onStartQuiz={() => setCurrentView("quiz")}
            />
          </motion.div>
        );
      case "chat":
      default:
        if (messages.length === 0) {
          return (
            <motion.div
              key="hero"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
              transition={{ duration: 0.4 }}
              className="flex-1 min-h-0 flex flex-col w-full overflow-y-auto"
            >
              <Hero
                learnerName={isDemo ? undefined : learnerName}
                onPreviewSample={onPreviewSample}
                isDemo={isDemo}
                onDemoLockTrigger={() => setShowDemoLock(true)}
                onSelectPrompt={(prompt) => {
                  const p = prompt.toLowerCase();
                  if (p === "diagnostic quiz" || p === "quiz") setCurrentView("quiz");
                  else if (p === "flashcard") setCurrentView("flashcards");
                  else if (p === "learning roadmap") setCurrentView("learning-path");
                  else if (visualOnly) onPreviewSample?.();
                  else handleSendMessage(prompt);
                }}
                onFileUpload={handleFileUpload}
                onExploreSubject={handleExploreSubject}
              />
            </motion.div>
          );
        }
        return (
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex-1 min-h-0 flex flex-col w-full overflow-hidden"
          >
            <ChatArea messages={messages} isGenerating={isGenerating} />
          </motion.div>
        );
    }
  };

  const openSources = () => {
    if (isDemo) setShowDemoLock(true);
    else setSourcesOpen(true);
  };
  const viewTitle: Record<string, string> = {
    chat: "AI tutor", dashboard: "Progress dashboard", flashcards: "Flashcards",
    "learning-path": "Learning path", quiz: "Diagnostic quiz", parent: "Parent / teacher",
    "subject-explore": "Subject explorer",
  };

  return (
    <div className="chat-workspace workspace-shell h-dvh w-full overflow-hidden bg-background text-foreground relative flex font-[family-name:var(--font-body)]">
      <Sidebar
        isDemo={isDemo}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        onNewChat={() => {
          if (isDemo && !visualOnly) { setShowDemoLock(true); return; }
          clearChat();
          setCurrentView("chat");
        }}
        onOpenHistory={() => isDemo ? setShowDemoLock(true) : setIsHistoryModalOpen(true)}
        onExportChat={handleExportChat}
        onOpenSources={openSources}
        onSelectSession={(id) => { loadSession(id); setCurrentView("chat"); }}
        currentView={currentView}
        onSelectView={setCurrentView}
        refreshTrigger={refreshTrigger}
        studyGroupMode={studyGroupMode}
        onToggleStudyGroup={() => isDemo ? setShowDemoLock(true) : toggleStudyGroupMode()}
      />
      <div className="min-w-0 flex flex-col flex-1 h-full">
        <header className="workspace-topbar flex items-center justify-between gap-3 shrink-0 min-h-[72px] border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button aria-label="Open navigation" aria-expanded={mobileNavOpen} aria-controls="workspace-navigation"
              onClick={() => setMobileNavOpen(true)} className="lg:hidden p-2 rounded-xl border border-border hover:bg-muted"><Menu size={21}/></button>
            <div className="min-w-0">
              <p className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">Workspace <ChevronRight size={12}/> Learn</p>
              <h1 className="font-heading text-base sm:text-lg font-semibold tracking-tight truncate">{viewTitle[currentView] || "AI tutor"}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:flex items-center gap-1.5 rounded-full bg-secondary border border-border px-3 py-1.5 text-[11px] font-semibold text-chat-link"><span className="size-1.5 rounded-full bg-primary"/>{visualOnly ? "Visual demo · sample data" : isDemo ? "Demo" : "Study session"}</span>
            {messages.length > 0 && !visualOnly && <button onClick={handleExportChat} aria-label="Export chat" title="Export chat" className="flex p-2 rounded-xl border border-border hover:bg-muted"><Download size={18}/></button>}
            <button onClick={openSources} aria-label="Study sources" className="flex items-center gap-2 border rounded-xl border-border px-3 py-2 hover:bg-muted text-xs font-medium"><FileText size={18}/><span className="hidden sm:inline">Sources</span></button>
            <span className="lg:hidden"><ThemeToggle/></span>
          </div>
        </header>
        {visualOnly && <div role="status" className="bg-secondary text-chat-link border-b border-border px-4 py-2 text-center text-[11px] font-semibold shrink-0">Visual preview · No login, live backend, or real account data.</div>}
        <div className="min-h-0 flex flex-1">
          <main className="flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden" aria-label={viewTitle[currentView] || "AI tutor"}>
        <AnimatePresence mode="wait">
          {renderView()}
        </AnimatePresence>

        {currentView === "chat" && (
          <div className="w-full shrink-0 relative z-10 border-t border-border bg-card pt-2">
            {studyGroupMode && (
              <div className="max-w-3xl mx-auto px-4 mb-2">
                <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-secondary border border-border text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-primary">✨</span>
                    <span className="text-chat-link">Study Group mode — Professor & Peer agents will discuss your question</span>
                  </div>
                  {messages.some(m => m.role === "assistant" && m.content.includes("Professor")) && (
                    <button
                      onClick={() => setWhiteboardOpen(true)}
                      className="px-3 py-1 rounded-lg bg-card text-chat-link font-medium hover:bg-muted transition-colors"
                    >
                      🎨 Open Whiteboard
                    </button>
                  )}
                </div>
              </div>
            )}
            <InputBar
              onSendMessage={handleSendMessage}
              isGenerating={isGenerating}
              onStop={stopGeneration}
              attachedDocuments={attachedDocuments}
              onDocumentToggle={handleDocumentToggle}
              isSpeaking={isSpeaking}
              onStopSpeaking={stopSpeaking}
              isDemo={isDemo}
              onDemoLockTrigger={() => setShowDemoLock(true)}
            />
          </div>
        )}
          </main>
          {currentView === "chat" && <WorkspaceContext
            sources={attachedDocuments} messageCount={messages.length} isDemo={isDemo}
            groupMode={studyGroupMode} onManage={openSources} onRemove={handleDocumentToggle}
            onNavigate={setCurrentView} onGroup={() => isDemo ? setShowDemoLock(true) : toggleStudyGroupMode()}
          />}
        </div>
      </div>
      <DocumentModal isOpen={sourcesOpen} onClose={() => setSourcesOpen(false)} onSelectDocument={handleDocumentToggle} />
      <DemoLockModal isOpen={showDemoLock} onClose={() => setShowDemoLock(false)} />

      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        onSelectSession={(id) => { loadSession(id); setCurrentView("chat"); }}
      />

      <InteractiveWhiteboard
        actions={whiteboardActions}
        isActive={whiteboardOpen}
        onClose={() => setWhiteboardOpen(false)}
      />
    </div>
  );
}
