"use client";

import { useEffect, useState } from "react";
import { Plus, MessageSquare, BookOpen, FileText, ChevronRight, ChevronLeft, GraduationCap, Brain, BarChart3, Layers, Users, Clock, Sparkles, X, Download, Compass } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { useUser, UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useVisualPreview } from "./VisualPreviewProvider";

interface RecentChat { id: string; title: string; updated_at: string; }

const groups = [
  { name: "Learn", items: [
    { view: "chat", icon: MessageSquare, label: "AI tutor" },
    { view: "learning-path", icon: Layers, label: "Learning path" },
    { view: "flashcards", icon: BookOpen, label: "Flashcards" },
    { view: "quiz", icon: Brain, label: "Diagnostic quiz" },
  ] },
  { name: "Reflect", items: [
    { view: "dashboard", icon: BarChart3, label: "Progress dashboard" },
    { view: "parent", icon: Users, label: "Parent / teacher" },
  ] },
];

type SidebarProps = {
  onNewChat?: () => void;
  onOpenHistory?: () => void;
  onExportChat?: () => void;
  onOpenSources?: () => void;
  onSelectSession?: (sessionId: string) => void;
  currentView?: string;
  onSelectView?: (view: string) => void;
  refreshTrigger?: number;
  studyGroupMode?: boolean;
  onToggleStudyGroup?: () => void;
  isDemo?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export default function Sidebar(props: SidebarProps) {
  const preview = useVisualPreview();
  return preview ? <SidebarContent {...props} isDemo={true} preview={true} /> : <ConnectedSidebar {...props}/>;
}
function ConnectedSidebar(props: SidebarProps) {
  const { user } = useUser();
  return <SidebarContent {...props} userId={user?.id} userName={user?.fullName || undefined} profileControl={<UserButton/>}/>;
}
function SidebarContent({
  onNewChat, onOpenHistory, onExportChat, onOpenSources, onSelectSession, currentView = "chat",
  onSelectView, refreshTrigger, studyGroupMode = false, onToggleStudyGroup, isDemo = false,
  mobileOpen = false, onMobileClose, userId, userName, profileControl, preview = false,
}: SidebarProps & {userId?: string; userName?: string; profileControl?: React.ReactNode; preview?: boolean}) {
  const [collapsed, setCollapsed] = useState(false);
  const [recentChats, setRecentChats] = useState<RecentChat[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchRecent = async () => {
      if (isDemo || !userId) { setRecentChats([]); return; }
      try {
        const res = await fetch(`${API_BASE}/sessions`, { signal: controller.signal });
        if (!res.ok) return;
        const data = await res.json();
        setRecentChats((data.sessions || []).slice(0, 5));
      } catch { /* keep previous state */ }
    };
    fetchRecent();
    const interval = setInterval(fetchRecent, 30000);
    return () => { controller.abort(); clearInterval(interval); };
  }, [refreshTrigger, isDemo, userId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handle = (event: KeyboardEvent) => { if (event.key === "Escape") onMobileClose?.(); };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [mobileOpen, onMobileClose]);

  const invoke = (callback: (() => void) | undefined) => { callback?.(); onMobileClose?.(); };
  const labelClass = collapsed ? "lg:sr-only" : "";
  const navClass = "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium w-full text-left transition-colors min-h-10";
  return (
    <>
      {mobileOpen && <button className="fixed inset-0 z-40 bg-black/45 lg:hidden" aria-label="Close navigation" onClick={onMobileClose} />}
      <aside id="workspace-navigation" aria-label="Study workspace navigation"
        className={cn("workspace-nav bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-col shrink-0 h-full overflow-hidden",
          mobileOpen ? "fixed inset-y-0 left-0 z-50 flex w-[min(19rem,calc(100vw-2rem))]" : "hidden lg:flex",
          collapsed ? "lg:w-[76px]" : "lg:w-[252px]")}>
        <div className="flex items-center justify-between gap-2 p-4 min-h-[72px] border-b border-border">
          <Link href="/" aria-label="CereBro home" className="flex items-center gap-3 min-w-0">
            <span className="size-10 shrink-0 rounded-[14px] bg-primary text-primary-foreground flex items-center justify-center"><GraduationCap size={23}/></span>
            <span className={cn("min-w-0", labelClass)}>
              <span className="block font-heading text-[18px] leading-tight font-bold tracking-tight">CereBro<span className="text-chat-link">.</span></span>
              <span className="block text-[10px] tracking-[0.16em] uppercase font-semibold text-muted-foreground">Study workspace</span>
            </span>
          </Link>
          <button onClick={onMobileClose} aria-label="Close menu" className="lg:hidden rounded-lg p-2 hover:bg-muted"><X size={20}/></button>
          {!collapsed && <button onClick={() => setCollapsed(true)} aria-label="Collapse navigation" title="Collapse navigation" className="hidden lg:block rounded-lg p-1.5 hover:bg-muted text-muted-foreground"><ChevronLeft size={18}/></button>}
        </div>
        {collapsed && <button onClick={() => setCollapsed(false)} aria-label="Expand navigation" title="Expand navigation" className="hidden lg:flex justify-center rounded-lg mx-3 mt-3 p-2 hover:bg-muted"><ChevronRight size={19}/></button>}
        <div className="p-3">
          <button onClick={() => invoke(onNewChat)} aria-label="New session" title="New session" className={cn("min-h-11 bg-primary text-primary-foreground rounded-xl flex items-center justify-center gap-2 w-full font-semibold text-sm hover:opacity-90 transition-opacity", collapsed && "lg:px-0")}>
            <Plus size={19} className="shrink-0"/><span className={labelClass}>New session</span>
          </button>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto scrollbar-hide px-3 pb-4 space-y-5">
          {groups.map(group => (
            <section key={group.name} className="space-y-1">
              <h2 className={cn("px-3 text-[10px] uppercase tracking-[0.18em] font-semibold text-muted-foreground mb-2", labelClass)}>{group.name}</h2>
              {group.items.map(({view,icon:Icon,label}) => {
                const active = currentView === view || (view === "chat" && currentView === "subject-explore");
                return <button key={view} onClick={() => invoke(() => onSelectView?.(view))} aria-label={label} aria-current={active ? "page" : undefined} title={label}
                  className={cn(navClass, active ? "bg-secondary text-chat-link font-semibold" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <Icon size={19} className="shrink-0"/><span className={labelClass}>{label}</span>
                  {active && !collapsed && <span className="ml-auto size-1.5 rounded-full bg-primary" aria-hidden="true"/>}
                </button>;
              })}
            </section>
          ))}
          <section className="space-y-1">
            <h2 className={cn("px-3 text-[10px] uppercase tracking-[0.18em] font-semibold text-muted-foreground mb-2", labelClass)}>Library</h2>
            <button onClick={() => invoke(onOpenSources)} aria-label="Study Sources" title="Study Sources" className={cn(navClass,"text-muted-foreground hover:bg-muted hover:text-foreground")}><FileText size={19} className="shrink-0"/><span className={labelClass}>Study sources</span></button>
            <button onClick={() => invoke(onOpenHistory)} aria-label="Study History" title="Study History" className={cn(navClass,"text-muted-foreground hover:bg-muted hover:text-foreground")}><Clock size={19} className="shrink-0"/><span className={labelClass}>Study history</span></button>
            <button onClick={() => invoke(onToggleStudyGroup)} aria-label="Study Group" aria-pressed={studyGroupMode} title="Study Group" className={cn(navClass,studyGroupMode ? "bg-secondary text-chat-link" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Sparkles size={19} className="shrink-0"/><span className={labelClass}>Study group</span>
              {!collapsed && <span className={cn("ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold border border-border", studyGroupMode && "bg-primary text-primary-foreground")}>{studyGroupMode?"ON":"OFF"}</span>}
            </button>
          </section>
          <section className={cn("pt-4 border-t border-border space-y-1",collapsed && "lg:hidden")}>
            <h2 className="px-3 text-[10px] uppercase tracking-[.18em] font-semibold text-muted-foreground mb-2">Recent sessions</h2>
            {recentChats.length === 0 ? <p className="px-3 py-2 text-xs text-muted-foreground leading-relaxed">Your conversations will appear here.</p> : recentChats.map(chat =>
              <button key={chat.id} title={chat.title} onClick={() => invoke(() => onSelectSession?.(chat.id))} className={cn(navClass,"text-muted-foreground text-xs hover:bg-muted hover:text-foreground")}><MessageSquare size={15} className="shrink-0"/><span className="truncate">{chat.title}</span></button>
            )}
          </section>
        </nav>
        <div className="border-t border-border p-3 shrink-0">
          {!collapsed && <div className="mb-2 flex items-center justify-between px-2 text-xs text-muted-foreground"><span>{isDemo ? "Demo workspace" : "Your workspace"}</span><ThemeToggle/></div>}
          <div className={cn("flex items-center gap-3 rounded-xl bg-secondary p-2", collapsed && "lg:flex-col")}>
            {profileControl || <span aria-hidden="true" className="size-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground font-semibold text-xs">D</span>}
            <div className={cn("min-w-0 flex-1",labelClass)}><p className="truncate text-sm font-semibold">{userName || "Guest learner"}</p><p className="text-xs text-muted-foreground">{preview ? "Visual preview" : isDemo ? "Explore a sample" : "Student account"}</p></div>
            {collapsed && <ThemeToggle/>}
          </div>
        </div>
      </aside>
    </>
  );
}
