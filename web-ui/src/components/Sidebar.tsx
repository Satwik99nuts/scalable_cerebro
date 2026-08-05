"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, MessageSquare, BookOpen, FileText, ChevronRight, ChevronLeft, GraduationCap, Pencil, Brain, BarChart3, Layers, Users, Clock, Sparkles } from "lucide-react";
import { UserButton, useUser } from "@clerk/nextjs";
import { API_BASE } from "@/lib/api";
import { ThemeToggle } from "./ThemeToggle";
import { useTheme } from "./ThemeProvider";
import { dark } from "@clerk/themes";
import { cn } from "@/lib/utils";
import DocumentModal from "./DocumentModal";

interface RecentChat {
  id: string;
  title: string;
  updated_at: string;
}

export default function Sidebar({
  onNewChat,
  onOpenHistory,
  onExportChat,
  onSelectDocument,
  onSelectSession,
  currentView = "chat",
  onSelectView,
  refreshTrigger,
  studyGroupMode = false,
  onToggleStudyGroup,
  isDemo = false,
}: {
  onNewChat?: () => void;
  onOpenHistory?: () => void;
  onExportChat?: () => void;
  onSelectDocument?: (doc: string | null) => void;
  onSelectSession?: (sessionId: string) => void;
  currentView?: string;
  onSelectView?: (view: string) => void;
  refreshTrigger?: number;
  studyGroupMode?: boolean;
  onToggleStudyGroup?: () => void;
  isDemo?: boolean;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  const [userName, setUserName] = useState("Guest User");
  const [isEditingName, setIsEditingName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [recentChats, setRecentChats] = useState<RecentChat[]>([]);
  const { user } = useUser();
  const { theme } = useTheme();

  useEffect(() => {
    const saved = localStorage.getItem("cerebro_user_name");
    if (saved) setUserName(saved);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchRecent = async () => {
      try {
        const headers: HeadersInit = {};
        if (user?.id) headers["X-User-Id"] = user.id;
        const res = await fetch(`${API_BASE}/sessions`, { signal: controller.signal, headers });
        const data = await res.json();
        const sessions: RecentChat[] = data.sessions || [];
        setRecentChats(sessions.slice(0, 5));
      } catch {
        // silent
      }
    };
    fetchRecent();
    const interval = setInterval(fetchRecent, 30000);
    return () => { controller.abort(); clearInterval(interval); };
  }, [refreshTrigger, user?.id]);

  const handleNameSave = () => {
    const trimmed = userName.trim();
    if (trimmed) {
      setUserName(trimmed);
      localStorage.setItem("cerebro_user_name", trimmed);
    } else {
      setUserName("Guest User");
      localStorage.setItem("cerebro_user_name", "Guest User");
    }
    setIsEditingName(false);
  };

  const startEditing = () => {
    setIsEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 50);
  };

  const NavButton = ({ view, icon: Icon, label }: { view: string; icon: React.ElementType; label: string }) => (
    <button
      onClick={() => onSelectView?.(view)}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
        currentView === view
          ? "bg-primary/10 text-primary font-medium"
          : "text-study-500 hover:text-study-200 hover:bg-study-800"
      )}
    >
      <Icon size={18} className={cn("transition-colors flex-shrink-0", currentView === view ? "text-primary" : "text-study-400 group-hover:text-study-300")} />
      {!isCollapsed && <span className="text-sm whitespace-nowrap">{label}</span>}
    </button>
  );

  return (
    <motion.aside
      initial={{ width: 260 }}
      animate={{ width: isCollapsed ? 72 : 260 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="h-screen flex flex-col border-r border-study-700 bg-card/80 backdrop-blur-xl absolute md:relative z-20 overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm flex-shrink-0">
            <GraduationCap className="w-5 h-5 text-primary-foreground" />
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="font-[family-name:var(--font-heading)] font-bold text-lg tracking-tight text-foreground whitespace-nowrap"
              >
                CereBro
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-2 rounded-lg hover:bg-study-800 transition-colors text-study-400 hover:text-study-200">
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* New Session */}
      <div className="px-3 py-2">
        <button
          onClick={onNewChat}
          className={cn(
            "w-full rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2 font-medium text-sm",
            isCollapsed ? "p-2.5 aspect-square" : "px-4 py-2.5"
          )}
        >
          <Plus className="w-4 h-4 flex-shrink-0" />
          {!isCollapsed && <span>New Session</span>}
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5 scrollbar-hide">
        {/* Recent Sessions */}
        <div>
          {!isCollapsed && <h3 className="px-3 mb-2 text-[11px] font-semibold text-study-400 uppercase tracking-wider">Recent</h3>}
          <div className="space-y-0.5">
            {recentChats.length === 0 ? (
              !isCollapsed && <div className="px-3 py-2 text-sm text-study-400 italic">No recent sessions</div>
            ) : (
              recentChats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => onSelectSession?.(chat.id)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-study-800 text-study-500 hover:text-study-200 transition-colors group"
                  title={chat.title}
                >
                  <MessageSquare size={16} className="text-study-400 group-hover:text-primary transition-colors flex-shrink-0" />
                  {!isCollapsed && <span className="text-sm truncate whitespace-nowrap">{chat.title}</span>}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Practice */}
        <div>
          {!isCollapsed && <h3 className="px-3 mb-2 text-[11px] font-semibold text-study-400 uppercase tracking-wider">Practice</h3>}
          <div className="space-y-0.5">
            <NavButton view="chat" icon={BookOpen} label="Tutor Chat" />
            <NavButton view="learning-path" icon={Layers} label="My Learning Path" />
            <NavButton view="flashcards" icon={FileText} label="Flashcards" />
            <NavButton view="quiz" icon={Brain} label="Diagnostic Quiz" />
          </div>
        </div>

        {/* Progress */}
        <div>
          {!isCollapsed && <h3 className="px-3 mb-2 text-[11px] font-semibold text-study-400 uppercase tracking-wider">Progress</h3>}
          <div className="space-y-0.5">
            <NavButton view="dashboard" icon={BarChart3} label="Dashboard" />
            <NavButton view="parent" icon={Users} label="Parent / Teacher" />
            <button onClick={() => onOpenHistory?.()} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-study-800 text-study-500 hover:text-study-200 transition-colors group">
              <Clock size={18} className="text-study-400 flex-shrink-0 group-hover:text-study-300 transition-colors" />
              {!isCollapsed && <span className="text-sm whitespace-nowrap">Study History</span>}
            </button>
          </div>
        </div>

        {/* Settings */}
        <div>
          {!isCollapsed && <h3 className="px-3 mb-2 text-[11px] font-semibold text-study-400 uppercase tracking-wider">More</h3>}
          <div className="space-y-0.5">
            <button
              onClick={onToggleStudyGroup}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group",
                studyGroupMode
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "hover:bg-study-800 text-study-500 hover:text-study-200"
              )}
            >
              <Sparkles size={18} className={cn("transition-colors flex-shrink-0", studyGroupMode ? "text-primary" : "text-study-400 group-hover:text-primary")} />
              {!isCollapsed && (
                <div className="flex items-center justify-between flex-1">
                  <span className="text-sm whitespace-nowrap">Study Group</span>
                  <div className={cn("w-8 h-4.5 rounded-full transition-all relative", studyGroupMode ? "bg-primary" : "bg-study-600")}>
                    <div className={cn("absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-all shadow-sm", studyGroupMode ? "left-4" : "left-0.5")} />
                  </div>
                </div>
              )}
            </button>
            <button onClick={() => setIsDocModalOpen(true)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-study-800 text-study-500 hover:text-study-200 transition-colors group">
              <FileText size={18} className="text-study-400 flex-shrink-0 group-hover:text-primary transition-colors" />
              {!isCollapsed && <span className="text-sm whitespace-nowrap">Study Sources</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Footer Profile */}
      <div className="p-3 border-t border-study-700">
        <div className="w-full flex items-center gap-3 p-2 rounded-xl">
          {isDemo ? (
            <>
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="font-bold text-primary text-sm">G</span>
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-study-200 truncate">Guest User</span>
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest mt-0.5">Demo Mode</span>
                  </div>
                  <ThemeToggle />
                </div>
              )}
            </>
          ) : (
            <div className="flex w-full items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserButton appearance={{ 
                  baseTheme: theme === "dark" ? dark : undefined,
                  elements: { userButtonAvatarBox: "w-9 h-9" } 
                }} />
                {!isCollapsed && (
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-study-200 truncate">My Account</span>
                    <span className="text-[10px] text-study-400 mt-0.5">Manage Profile</span>
                  </div>
                )}
              </div>
              {!isCollapsed && <ThemeToggle />}
            </div>
          )}
        </div>
      </div>

      <DocumentModal isOpen={isDocModalOpen} onClose={() => setIsDocModalOpen(false)} onSelectDocument={onSelectDocument} />
    </motion.aside>
  );
}
