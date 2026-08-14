"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import Sidebar from "@/components/Sidebar";
import Hero from "@/components/Hero";
import ChatArea from "@/components/ChatArea";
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
      <HomeContent />
    </Suspense>
  );
}

function HomeContent() {
  const searchParams = useSearchParams();
  const isDemo = searchParams.get("demo") === "true";
  const { user } = useUser();
  
  const { messages, isGenerating, sendMessage, stopGeneration, clearChat, loadSession, attachedDocuments, toggleDocument, isSpeaking, stopSpeaking, sessionId, studyGroupMode, toggleStudyGroupMode } = useChatWebSocket();
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [currentView, setCurrentView] = useState("chat");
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
    sendMessage(text, user?.id);
  }, [sendMessage, isDemo, user?.id]);

  const handleDocumentToggle = useCallback((name: string | null) => {
    if (isDemo) {
      setShowDemoLock(true);
      return;
    }
    toggleDocument(name);
  }, [toggleDocument, isDemo]);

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
            <DiagnosticQuiz onDemoLockTrigger={() => setShowDemoLock(true)} />
          </motion.div>
        );
      case "parent":
        return (
          <motion.div key="parent" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 w-full h-full">
            <ParentView onDemoLockTrigger={() => setShowDemoLock(true)} />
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
              className="flex-1 flex flex-col w-full h-full overflow-y-auto"
            >
              <Hero 
                isDemo={isDemo}
                onDemoLockTrigger={() => setShowDemoLock(true)}
                onSelectPrompt={(prompt) => {
                  const p = prompt.toLowerCase();
                  if (p.includes("quiz")) setCurrentView("quiz");
                  else if (p.includes("flashcard")) setCurrentView("flashcards");
                  else if (p.includes("learning") || p.includes("roadmap")) setCurrentView("learning-path");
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
            className="flex-1 flex flex-col w-full h-full overflow-hidden"
          >
            <ChatArea messages={messages} isGenerating={isGenerating} />
          </motion.div>
        );
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground relative font-[family-name:var(--font-body)]">
      {/* Subtle background gradient */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80vw] h-[40vh] bg-primary/5 blur-[100px] rounded-full pointer-events-none" />
      
      <Sidebar 
        isDemo={isDemo}
        onNewChat={() => { 
          if (isDemo) {
            setShowDemoLock(true);
            return;
          }
          clearChat(); 
          setCurrentView("chat"); 
        }} 
        onOpenHistory={() => setIsHistoryModalOpen(true)} 
        onExportChat={handleExportChat} 
        onSelectDocument={handleDocumentToggle} 
        onSelectSession={(id) => { loadSession(id); setCurrentView("chat"); }}
        currentView={currentView}
        onSelectView={(view) => {
          if (view === "subject-explore" && !exploringSubject) {
            // If no subject set yet, go back to chat/hero for them to enter one
            setCurrentView("chat");
            clearChat();
          } else {
            setCurrentView(view);
          }
        }}
        refreshTrigger={refreshTrigger}
        studyGroupMode={studyGroupMode}
        onToggleStudyGroup={toggleStudyGroupMode}
      />
      
      <main className="flex-1 flex flex-col relative z-10 w-full md:w-auto h-full overflow-hidden">
        {/* Top subtle border */}
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/20 to-transparent z-20" />

        <AnimatePresence mode="wait">
          {renderView()}
        </AnimatePresence>

        {currentView === "chat" && (
          <div className="w-full relative z-30 bg-gradient-to-t from-background via-background/95 to-transparent pt-10">
            {studyGroupMode && (
              <div className="max-w-3xl mx-auto px-4 mb-2">
                <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-primary">✨</span>
                    <span className="text-primary">Study Group mode — Professor & Peer agents will discuss your question</span>
                  </div>
                  {messages.some(m => m.role === "assistant" && m.content.includes("Professor")) && (
                    <button
                      onClick={() => setWhiteboardOpen(true)}
                      className="px-3 py-1 rounded-lg bg-primary/20 text-primary font-medium hover:bg-primary/30 transition-colors"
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

      <HistoryModal 
        isOpen={isHistoryModalOpen} 
        onClose={() => setIsHistoryModalOpen(false)} 
        onSelectSession={loadSession} 
      />

      <InteractiveWhiteboard
        actions={whiteboardActions}
        isActive={whiteboardOpen}
        onClose={() => setWhiteboardOpen(false)}
      />
    </div>
  );
}
