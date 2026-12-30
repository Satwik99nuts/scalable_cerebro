"use client";
import { ArrowRight, BookOpen, FileText, MessageSquare, Sparkles, Upload, Layers, Brain, BarChart3, X } from "lucide-react";

export default function WorkspaceContext({ sources, messageCount, isDemo, groupMode, onManage, onRemove, onNavigate, onGroup }: {
  sources: string[]; messageCount: number; isDemo: boolean; groupMode: boolean;
  onManage: () => void; onRemove: (name: string) => void; onNavigate: (view: string) => void; onGroup: () => void;
}) {
  return (
    <aside className="hidden xl:flex flex-col gap-5 min-h-0 overflow-y-auto border-l border-border bg-card px-5 py-6 w-[264px] shrink-0" aria-label="Study context">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.18em] text-muted-foreground">Session context</p>
        <h2 className="font-heading text-lg font-semibold mt-2">Your study space</h2>
        <p className="text-xs text-muted-foreground leading-relaxed mt-1">Keep your notes, tutor and practice tools in sync.</p>
      </div>
      <section className="rounded-2xl border border-border p-4 bg-background">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold"><FileText size={17} className="text-chat-link"/> Sources</span>
          <span className="text-xs rounded-md bg-secondary px-2 py-1 font-semibold text-chat-link">{sources.length}</span>
        </div>
        {sources.length ? <ul className="space-y-2 mt-3">{sources.map(name => <li key={name} className="flex items-center gap-2 text-xs text-muted-foreground"><FileText size={14} className="shrink-0"/><span className="min-w-0 flex-1 truncate" title={name}>{name}</span><button onClick={() => onRemove(name)} aria-label={`Remove ${name} from session`} className="p-1 hover:bg-muted rounded"><X size={14}/></button></li>)}</ul> :
          <p className="text-xs leading-relaxed text-muted-foreground mt-3">No source selected. Attach a document to guide the tutor.</p>}
        <button onClick={onManage} className="mt-4 w-full rounded-xl py-2.5 border border-border bg-card hover:bg-muted flex gap-2 items-center justify-center text-xs font-semibold"><Upload size={15}/> Manage sources</button>
      </section>
      <section className="border border-border rounded-2xl p-4 bg-background">
        <div className="flex gap-2 items-center text-sm font-semibold"><MessageSquare size={17} className="text-chat-link"/> This session</div>
        <p className="text-2xl font-bold tracking-tight mt-3">{messageCount}<span className="text-xs text-muted-foreground font-medium ml-2">messages</span></p>
        <button onClick={onGroup} aria-pressed={groupMode} className="w-full rounded-xl mt-3 bg-secondary text-chat-link flex justify-between items-center px-3 py-2.5 text-xs font-semibold"><span className="flex gap-1.5 items-center"><Sparkles size={15}/> Study group</span><span>{groupMode ? "On" : "Off"}</span></button>
      </section>
      <section>
        <h3 className="text-[11px] uppercase font-bold tracking-[.18em] text-muted-foreground mb-3">Keep learning</h3>
        <div className="space-y-1.5">
          {[
            ["learning-path", "Plan your study", Layers],
            ["flashcards", "Review flashcards", BookOpen],
            ["quiz", "Check knowledge", Brain],
            ["dashboard", "Track progress", BarChart3],
          ].map(([view,label,Icon]) => {
            const Symbol = Icon as typeof Brain;
            return <button key={String(view)} onClick={() => onNavigate(String(view))} className="flex items-center w-full gap-2.5 rounded-xl p-2.5 hover:bg-muted text-left text-xs font-medium text-muted-foreground hover:text-foreground"><Symbol size={17} className="text-chat-link"/><span className="flex-1">{String(label)}</span><ArrowRight size={14}/></button>;
          })}
        </div>
      </section>
      <p className="mt-auto text-[11px] leading-relaxed text-muted-foreground">{isDemo ? "Demo mode uses sample learning content." : "AI answers can be wrong. Check the source before relying on important information."}</p>
    </aside>
  );
}
