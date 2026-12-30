"use client";

import { useState, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Upload, Search, BookOpen, ArrowRight, Brain, Lightbulb, FileText, Sparkles, Layers, CircleCheck, MessageSquare, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  { icon: Brain, title: "Check your knowledge", description: "Find gaps with a diagnostic quiz", prompt: "diagnostic quiz", tint: "text-chat-info" },
  { icon: Lightbulb, title: "Understand a concept", description: "Get a step-by-step explanation", prompt: "Help me understand a concept. Ask me what I am learning.", tint: "text-chat-warning" },
  { icon: BookOpen, title: "Review flashcards", description: "Practice your recall", prompt: "flashcard", tint: "text-chat-link" },
  { icon: Layers, title: "Build a learning path", description: "Plan your next learning steps", prompt: "learning roadmap", tint: "text-chat-link" },
];

export default function Hero({ onSelectPrompt, onFileUpload, onExploreSubject, isDemo, onDemoLockTrigger, learnerName, onPreviewSample }: {
  onSelectPrompt: (prompt: string) => void; onFileUpload?: (files: FileList) => void; onExploreSubject?: (subject: string) => void;
  isDemo?: boolean; onDemoLockTrigger?: () => void; learnerName?: string; onPreviewSample?: () => void;
}) {
  const [subjectInput, setSubjectInput] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const reduceMotion = useReducedMotion();
  const handleSubjectSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!subjectInput.trim()) return;
    if (isDemo) { onDemoLockTrigger?.(); return; }
    if (onExploreSubject) onExploreSubject(subjectInput.trim());
    else onSelectPrompt(`Help me study ${subjectInput.trim()}.`);
    setSubjectInput("");
  };
  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    if (isDemo) { onDemoLockTrigger?.(); return; }
    onFileUpload?.(files);
  };

  return (
    <motion.div initial={reduceMotion ? false : {opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.25}}
      className="workspace-home flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-7 lg:px-9 py-6 sm:py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-[.16em] uppercase text-muted-foreground">Your learning workspace</span>
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-secondary border border-border text-[11px] font-semibold text-chat-link"><Sparkles size={13}/> Personal study assistant</span>
      </div>
      <section className="hero-olive relative isolate overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10 grid gap-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="relative z-10 flex flex-col justify-center">
          <p className="text-[11px] font-semibold uppercase tracking-[.2em] mb-4 hero-kicker">Learn with clarity</p>
          <h2 className="font-heading text-[clamp(2rem,4.3vw,3.6rem)] leading-[1.12] font-bold tracking-[-.055em]">
            {learnerName ? `Hi, ${learnerName}.` : "Make learning"}<br/><span className="hero-accent">{learnerName ? "Ready to learn?" : "feel natural."}</span>
          </h2>
          <p className="mt-4 hero-subtext text-sm leading-relaxed max-w-md">Bring your questions, notes and curiosity. CereBro helps you understand the material, practice and track your next steps.</p>
          <form onSubmit={handleSubjectSubmit} className="mt-6 flex items-center max-w-lg rounded-xl bg-card text-card-foreground gap-2 border border-border p-1.5 shadow-lg">
            <Search size={19} className="ml-2 text-chat-link shrink-0"/>
            <input aria-label="Enter a subject" value={subjectInput} onChange={e=>setSubjectInput(e.target.value)} placeholder="Explore a subject…" className="flex-1 min-w-0 bg-transparent px-1 py-2.5 text-sm placeholder:text-muted-foreground placeholder:opacity-100 outline-none"/>
            <button type="submit" disabled={!subjectInput.trim()} aria-label="Explore subject" className="rounded-lg bg-primary text-primary-foreground p-2.5 shrink-0 disabled:opacity-50 hover:opacity-90"><ArrowRight size={19}/></button>
          </form>
        </div>
        <div className="hero-art relative z-10 flex items-center justify-center min-h-[185px]" aria-hidden="true">
          <div className="study-orbit orbit-one"/><div className="study-orbit orbit-two"/>
          <span className="orbit-star orbit-star-a">✦</span><span className="orbit-star orbit-star-b">✦</span>
          <div className="orbit-book shadow-2xl"><div className="flex items-center gap-2"><BookOpen size={21}/><span className="text-[10px] font-bold tracking-[.12em] uppercase">Study notes</span></div><div className="space-y-2 mt-6"><div className="orbit-line w-4/5"/><div className="orbit-line w-full"/><div className="orbit-line w-3/5"/><div className="orbit-line w-[90%]"/></div><div className="flex items-center gap-2 mt-5 text-[11px] font-semibold"><CircleCheck size={14}/> Ready to learn</div></div>
          <div className="orbit-chip orbit-chip-a"><Brain size={18}/> Understand</div>
          <div className="orbit-chip orbit-chip-b"><MessageSquare size={18}/> Ask anything</div>
        </div>
      </section>
      {isDemo && <section className="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-2xl bg-secondary border border-border p-4 sm:p-5">
        <span className="rounded-xl bg-card p-3 text-chat-link"><Sparkles size={21}/></span>
        <div className="flex-1 min-w-0"><h3 className="text-sm font-semibold">Explore the demo</h3><p className="text-xs mt-1 text-muted-foreground">Try sample quizzes or flashcards. Create an account to study your own documents.</p></div>
        {onPreviewSample && <button onClick={onPreviewSample} className="bg-card text-card-foreground border border-border hover:bg-muted rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 shrink-0">View sample chat <MessageSquare size={15}/></button>}
        <button onClick={()=>onSelectPrompt("quiz")} className="bg-primary text-primary-foreground rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center gap-2 shrink-0 hover:opacity-90">Try sample quiz <ArrowRight size={15}/></button>
      </section>}
      <section>
        <div className="flex justify-between items-end gap-2 mb-3">
          <div><p className="text-[11px] uppercase tracking-[.16em] font-bold text-chat-warning">Your next step</p><h3 className="font-heading text-xl font-semibold tracking-tight mt-1">Start a study activity</h3></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3">
          {actions.map(({icon:Icon,title,description,prompt,tint}) => (
            <button key={title} onClick={()=>onSelectPrompt(prompt)} className="workspace-tile flex flex-col text-left p-4 sm:p-5 bg-card text-card-foreground rounded-2xl border border-border hover:border-primary transition-colors hover:shadow-sm min-h-[144px]">
              <div className="flex items-center justify-between gap-2 mb-4"><span className={cn("rounded-xl bg-secondary p-2.5",tint)}><Icon size={21}/></span><ArrowRight size={18} className="text-chat-link"/></div>
              <h4 className="text-sm font-semibold leading-snug">{title}</h4><p className="text-xs mt-1.5 leading-relaxed text-muted-foreground">{description}</p>
            </button>
          ))}
        </div>
      </section>
      <section onDragOver={e=>{e.preventDefault();setIsDragOver(true)}} onDragLeave={()=>setIsDragOver(false)} onDrop={e=>{e.preventDefault();setIsDragOver(false);handleFiles(e.dataTransfer.files)}}
        className={cn("flex gap-4 flex-wrap sm:flex-nowrap sm:items-center p-4 sm:p-5 rounded-2xl border border-dashed bg-card text-card-foreground",isDragOver ? "border-primary bg-secondary":"border-border")}>
        <span className="bg-secondary rounded-xl p-3 text-chat-link shrink-0"><Upload size={21}/></span>
        <div className="min-w-0 flex-1"><h3 className="text-sm font-semibold">Bring your study material</h3><p className="text-xs mt-1 text-muted-foreground leading-relaxed">PDF, TXT, DOCX, MD or CSV · Up to 5 MiB per file</p></div>
        <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.txt,.md,.csv,.docx" multiple onChange={e=>{handleFiles(e.target.files);e.target.value=""}}/>
        <button onClick={()=>isDemo ? onDemoLockTrigger?.():fileInputRef.current?.click()} className="rounded-xl px-4 py-2.5 text-xs font-semibold border border-border hover:bg-muted flex gap-2 items-center shrink-0">Upload notes <ChevronRight size={16}/></button>
      </section>
    </motion.div>
  );
}
