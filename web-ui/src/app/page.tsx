"use client";

import Link from "next/link";
import { BookOpen, Brain, Users, Sparkles, Upload, BarChart3, ArrowRight, GraduationCap, Check, Layers, FileText, MessageSquare } from "lucide-react";
import { SignInButton, Show, UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useVisualPreview } from "@/components/VisualPreviewProvider";

const features = [
  { title:"Understand anything", desc:"Ask about your study material, get explanations and inspect cited sources.", icon:Brain, color:"text-chat-link"},
  { title:"Practice recall", desc:"Create and review flashcards with spaced repetition.", icon:BookOpen, color:"text-chat-warning"},
  { title:"Find your gaps", desc:"Use diagnostic quizzes to identify concepts worth reviewing.", icon:Sparkles, color:"text-chat-info"},
  { title:"Follow a roadmap", desc:"Build a learning path that adapts to your mastery.", icon:Layers, color:"text-chat-link"},
  { title:"Bring your notes", desc:"Upload study documents and choose which ones guide the tutor.", icon:Upload, color:"text-chat-warning"},
  { title:"Study together", desc:"Explore concepts with Professor and Peer AI agents.", icon:Users, color:"text-chat-info"},
];

export default function LandingPage(){
  const preview = useVisualPreview();
  return (
    <div className="landing-study h-dvh overflow-y-auto bg-background text-foreground font-[family-name:var(--font-body)]">
      <header className="sticky top-0 z-30 bg-card border-b border-border">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 min-h-[72px] flex items-center gap-3 justify-between">
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="CereBro home"><div className="size-10 rounded-[14px] bg-primary text-primary-foreground flex items-center justify-center"><GraduationCap size={23}/></div><span className="font-heading font-bold tracking-tight text-xl">CereBro<span className="text-chat-link">.</span></span></Link>
          <nav aria-label="Landing navigation" className="hidden md:flex gap-7 text-sm font-medium text-muted-foreground"><a href="#features" className="hover:text-foreground">Features</a><a href="#how" className="hover:text-foreground">How it works</a><a href="#start" className="hover:text-foreground">Start learning</a></nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle/>
            <Link href="/app?demo=true" className="hidden sm:inline-flex px-3 py-2.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold">Demo</Link>
            {preview ? <Link href="/app?demo=true" className="px-3 sm:px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold">Open visual demo</Link> : <>{/* Clerk controls are rendered only with configured auth. */}            <Show when="signed-in"><Link href="/app" className="px-3 sm:px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">Open app</Link><UserButton/></Show>
            <Show when="signed-out"><SignInButton mode="modal"><button className="px-3 sm:px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90">Log in</button></SignInButton></Show></>}

          </div>
        </div>
      </header>
      {preview && <div role="status" className="px-4 py-3 bg-secondary border-b border-border text-center text-xs font-semibold text-chat-link">Design preview · Synthetic sample data only. Account and backend functions are disabled.</div>}
      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pb-16">
        <section className="grid lg:grid-cols-[1.05fr_.95fr] items-center gap-6 lg:gap-10 py-12 lg:py-20">
          <div>
            <p className="inline-flex gap-2 items-center bg-secondary px-3 py-1.5 rounded-full text-[11px] font-bold text-chat-link uppercase tracking-[.14em] mb-6"><Sparkles size={14}/> Your personal study companion</p>
            <h1 className="font-heading font-bold text-[clamp(2.8rem,6vw,5.6rem)] tracking-[-.065em] leading-[1.05] max-w-3xl">A smarter way to <span className="text-chat-link">learn.</span></h1>
            <p className="mt-6 text-base md:text-lg text-muted-foreground leading-relaxed max-w-lg">Turn your notes into clear explanations, practice questions and a personal learning plan. Everything lives in one focused workspace.</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href={preview ? "/app?demo=true" : "/sign-up"} className="rounded-xl bg-primary text-primary-foreground px-6 py-3.5 text-sm font-semibold inline-flex gap-3 items-center hover:opacity-90">{preview ? "Open visual preview" : "Start learning free"} <ArrowRight size={18}/></Link>
              <Link href="/app?demo=true" className="rounded-xl border border-border bg-card text-card-foreground px-6 py-3.5 text-sm font-semibold hover:bg-muted">Explore the demo</Link>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-7 text-xs text-muted-foreground font-medium">
              {["Document-based study","Adaptive practice","Source citations"].map(t=><span key={t} className="inline-flex items-center gap-1.5"><Check size={15} className="text-chat-link"/>{t}</span>)}
            </div>
          </div>
          <div className="hero-olive rounded-[30px] p-5 sm:p-8 lg:p-10 relative overflow-hidden isolate">
            <div className="study-orbit orbit-one right-0 top-3 opacity-60"/><div className="study-orbit orbit-two right-3 top-12"/>
            <div className="relative z-10">
              <div className="flex items-center gap-2 font-semibold text-[11px] tracking-[.15em] uppercase hero-kicker"><Sparkles size={15}/> Inside your workspace</div>
              <div className="mt-5 bg-card text-card-foreground rounded-2xl border border-border p-4 sm:p-5 shadow-2xl">
                <div className="flex gap-2 items-center"><span className="rounded-xl bg-primary text-primary-foreground p-2"><Brain size={20}/></span><div><h2 className="font-heading font-semibold text-sm">CereBro Tutor</h2><p className="text-[11px] text-muted-foreground mt-0.5">Illustrative study session</p></div><span className="ml-auto text-[10px] text-chat-link font-semibold rounded-full bg-secondary px-2 py-1">AI tutor</span></div>
                <div className="rounded-xl p-3 bg-chat-user text-chat-user-foreground text-xs mt-5 ml-7 leading-relaxed">Can you explain why plants need sunlight?</div>
                <div className="rounded-xl p-3 border border-border text-xs mt-3 mr-4 leading-relaxed"><p className="font-semibold mb-1">Let’s break it down.</p>Plants use energy from light to make sugars through photosynthesis.</div>
                <div className="mt-3 rounded-lg bg-secondary text-chat-link text-[10px] font-semibold flex items-center gap-2 p-2"><FileText size={14}/> Example citation · Biology notes, p. 4</div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  <div className="bg-background border border-border p-3 rounded-xl"><BookOpen size={18} className="text-chat-warning mb-2"/><p className="text-[11px] font-semibold">Flashcards</p></div>
                  <div className="bg-background border border-border p-3 rounded-xl"><BarChart3 size={18} className="text-chat-link mb-2"/><p className="text-[11px] font-semibold">Progress</p></div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section id="features" className="py-10 lg:py-16 scroll-mt-24 border-t border-border">
          <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-8"><div><p className="uppercase tracking-[.18em] text-xs font-bold text-chat-warning">The complete study toolkit</p><h2 className="font-heading text-3xl sm:text-4xl font-semibold mt-2 tracking-tight">From notes to understanding.</h2></div><p className="text-sm max-w-sm text-muted-foreground leading-relaxed">Choose the right activity at the right moment: learn a concept, review it, or check your progress.</p></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({icon:Icon,title,desc,color})=><article key={title} className="bg-card border border-border rounded-2xl p-6 hover:border-primary transition-colors"><span className={`inline-flex rounded-xl p-3 bg-secondary ${color}`}><Icon size={25}/></span><h3 className="font-heading font-semibold text-lg mt-5">{title}</h3><p className="text-sm text-muted-foreground mt-2 leading-relaxed">{desc}</p></article>)}
          </div>
        </section>
        <section id="how" className="py-12 border-t border-border scroll-mt-24 grid lg:grid-cols-2 gap-7 items-center">
          <div><p className="text-xs uppercase tracking-[.18em] font-bold text-chat-warning">How it works</p><h2 className="font-heading font-semibold text-4xl tracking-tight mt-2">Study at your own pace.</h2><p className="text-muted-foreground text-sm leading-relaxed mt-4 max-w-lg">CereBro retrieves passages from your chosen documents and supports you with learning activities. Always verify important information against the original source.</p></div>
          <div className="space-y-3">{[{n:"01",title:"Upload or explore",desc:"Add a document or choose a subject to study."},{n:"02",title:"Ask and understand",desc:"Use the tutor for explanations and source-based questions."},{n:"03",title:"Review and improve",desc:"Return to flashcards, quizzes and the learning path."}].map(step=><div key={step.n} className="rounded-2xl border border-border bg-card flex gap-4 items-start p-4 sm:p-5"><span className="bg-secondary text-chat-link rounded-xl px-3 py-2 font-semibold text-sm">{step.n}</span><div><h3 className="text-sm font-semibold">{step.title}</h3><p className="text-xs text-muted-foreground mt-1">{step.desc}</p></div></div>)}</div>
        </section>
        <section id="start" className="hero-olive rounded-[28px] p-7 md:p-12 grid md:grid-cols-[1fr_auto] gap-6 items-center scroll-mt-24"><div><p className="text-xs font-semibold uppercase tracking-[.17em] hero-kicker">Make the next session count</p><h2 className="font-heading font-semibold text-3xl md:text-4xl mt-3">Ready to learn something new?</h2><p className="hero-subtext mt-3 text-sm">Start in your own study workspace or explore a sample first.</p></div><Link href="/app?demo=true" className="inline-flex gap-2 items-center rounded-xl bg-card text-card-foreground font-semibold px-6 py-3.5 text-sm hover:opacity-90">Explore CereBro <ArrowRight size={18}/></Link></section>
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">CereBro is an AI study assistant. Always verify important information.</footer>
    </div>
  );
}
