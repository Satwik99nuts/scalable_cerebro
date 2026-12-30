"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Atom, Brain, Code, FlaskConical, Globe, BarChart3, Layers, Zap, BookOpen, Puzzle,
  Target, Trophy, ArrowRight, ChevronRight, Sparkles, MapPin, 
  Lightbulb, Rocket, GraduationCap, ArrowLeft, Play
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { cn } from "@/lib/utils";

/* ── Type Definitions ──────────────────────────────────────────────── */

interface KeyConcept {
  name: string;
  description: string;
  icon_hint: string;
}

interface Subtopic {
  name: string;
  description: string;
  why_important: string;
  bloom_level: number;
  prerequisites: string[];
}

interface RealWorldApp {
  title: string;
  description: string;
}

interface FocusArea {
  name: string;
  description: string;
  icon_hint: string;
}

interface ExploreData {
  subject: string;
  description: string;
  key_concepts: KeyConcept[];
  subtopics: Subtopic[];
  real_world_applications: RealWorldApp[];
  focus_areas: FocusArea[];
}

/* ── Icon Mapping ──────────────────────────────────────────────────── */

const ICON_MAP: Record<string, React.ReactNode> = {
  atom: <Atom className="w-5 h-5" />,
  brain: <Brain className="w-5 h-5" />,
  code: <Code className="w-5 h-5" />,
  flask: <FlaskConical className="w-5 h-5" />,
  globe: <Globe className="w-5 h-5" />,
  chart: <BarChart3 className="w-5 h-5" />,
  layers: <Layers className="w-5 h-5" />,
  zap: <Zap className="w-5 h-5" />,
  book: <BookOpen className="w-5 h-5" />,
  puzzle: <Puzzle className="w-5 h-5" />,
  target: <Target className="w-5 h-5" />,
  trophy: <Trophy className="w-5 h-5" />,
};

const getIcon = (hint: string) => ICON_MAP[hint] || <Sparkles className="w-5 h-5" />;

const BLOOM_LABELS: Record<number, string> = {
  1: "Remember", 2: "Understand", 3: "Apply",
  4: "Analyze", 5: "Evaluate", 6: "Create",
};

const BLOOM_COLORS: Record<number, string> = {
  1: "text-chat-success border-sage/25 bg-emerald-500/8",
  2: "text-chat-link border-indigo-400/25 bg-indigo-600/8",
  3: "text-chat-link border-amber-bright/25 bg-indigo-500/8",
  4: "text-chat-info border-lavender/25 bg-lavender/8",
  5: "text-chat-info-soft border-lavender-soft/25 bg-lavender-soft/8",
  6: "text-chat-success-bright border-sage-bright/25 bg-emerald-500-bright/8",
};

const CONCEPT_ACCENT_COLORS = [
  "from-indigo-600/20 to-emerald-500/20",
  "from-lavender/20 to-amber-glow/20",
  "from-sage/20 to-lavender/20",
  "from-amber-bright/20 to-lavender/20",
  "from-sage-bright/20 to-amber-glow/20",
  "from-lavender-soft/20 to-emerald-500/20",
];

/* ── Animations ────────────────────────────────────────────────────── */

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 24 } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: { type: "spring" as const, stiffness: 300, damping: 25 } },
};

/* ── Component Props ───────────────────────────────────────────────── */

interface SubjectExplorerProps {
  subject: string;
  onBack: () => void;
  onStartLearning: (subject: string, focus: string) => void;
  onStartQuiz: () => void;
}

/* ── Main Component ────────────────────────────────────────────────── */

export default function SubjectExplorer({ subject, onBack, onStartLearning, onStartQuiz }: SubjectExplorerProps) {
  const [data, setData] = useState<ExploreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFocus, setSelectedFocus] = useState<string | null>(null);
  const [hoveredConcept, setHoveredConcept] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchExploration = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/subject/explore`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || "Failed to generate exploration");
        }
        const d: ExploreData = await res.json();
        setData(d);
      } catch (err: unknown) {
        console.error("Subject explore failed:", err);
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    };
    if (subject) fetchExploration();
  }, [subject]);

  /* ── Loading State ─────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full gap-6 p-8">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="relative w-20 h-20"
        >
          <div className="absolute inset-0 rounded-full border-2 border-indigo-400/20" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-amber-glow animate-spin" />
          <div className="absolute inset-2 rounded-full border-2 border-transparent border-b-sage animate-spin" style={{ animationDirection: "reverse", animationDuration: "1.5s" }} />
          <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-chat-link" />
        </motion.div>
        <div className="text-center">
          <motion.p
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-lg text-muted-foreground font-medium"
          >
            Exploring <span className="text-chat-link font-bold">{subject}</span>
          </motion.p>
          <p className="text-sm text-muted-foreground mt-1">Generating your personalized insight…</p>
        </div>
      </div>
    );
  }

  /* ── Error State ───────────────────────────────────────────────── */
  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full gap-4 p-8">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <Zap className="w-8 h-8 text-chat-danger" />
        </div>
        <p className="text-muted-foreground text-center max-w-md">{error}</p>
        <button
          onClick={onBack}
          className="px-6 py-2.5 rounded-xl border border-border hover:bg-muted transition-colors flex items-center gap-2 text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  if (!data) return null;

  /* ── Main Render ───────────────────────────────────────────────── */
  return (
    <div ref={scrollRef} className="flex-1 h-full overflow-y-auto scrollbar-hide">
      {/* Floating Background Elements */}
      <div className="fixed top-20 right-20 w-64 h-64 bg-indigo-600/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="fixed bottom-20 left-20 w-48 h-48 bg-lavender/5 rounded-full blur-[80px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6 py-8 pb-24 space-y-12">
        {/* ═══ SECTION 1: Hero Header ═══ */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative"
        >
          {/* Back Button */}
          <button
            onClick={onBack}
            className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          {/* Subject Title */}
          <div className="relative">
            {/* Glow behind title */}
            <div className="absolute -top-8 left-0 w-96 h-24 bg-gradient-to-r from-indigo-600/10 to-emerald-500/10 blur-[60px] rounded-full pointer-events-none" />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
              className="relative"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-600/15 to-emerald-500/15 border border-indigo-400/25">
                  <GraduationCap className="w-6 h-6 text-chat-link" />
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">Subject Exploration</span>
              </div>
              <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-black tracking-tight mb-4">
                <span className="text-chat-link">{data.subject}</span>
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-3xl"
            >
              {data.description}
            </motion.p>

            {/* Stats Row */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="flex flex-wrap gap-4 mt-6"
            >
              {[
                { label: "Key Concepts", value: data.key_concepts.length, icon: <Lightbulb className="w-3.5 h-3.5" /> },
                { label: "Topics", value: data.subtopics.length, icon: <Layers className="w-3.5 h-3.5" /> },
                { label: "Applications", value: data.real_world_applications.length, icon: <Rocket className="w-3.5 h-3.5" /> },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card text-card-foreground border border-border text-sm">
                  <span className="text-chat-link">{stat.icon}</span>
                  <span className="text-foreground font-semibold">{stat.value}</span>
                  <span className="text-muted-foreground">{stat.label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Glow Divider */}
          <div className="mt-10 h-[1px] bg-gradient-to-r from-transparent via-amber-glow/20 to-transparent" />
        </motion.div>


        {/* ═══ SECTION 2: Key Concepts (Bento Grid) ═══ */}
        <motion.section variants={stagger} initial="hidden" animate="show">
          <motion.div variants={fadeUp} className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-secondary border border-indigo-400/15">
              <Lightbulb className="w-5 h-5 text-chat-link" />
            </div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold">
              Key <span className="text-chat-link">Concepts</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.key_concepts.map((concept, i) => (
              <motion.div
                key={concept.name}
                variants={scaleIn}
                onMouseEnter={() => setHoveredConcept(i)}
                onMouseLeave={() => setHoveredConcept(null)}
                className="group relative"
              >
                {/* Animated gradient border */}
                <div className={cn(
                  "absolute -inset-[1px] rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500",
                  "bg-gradient-to-r",
                  CONCEPT_ACCENT_COLORS[i % CONCEPT_ACCENT_COLORS.length]
                )} />

                <div className="relative p-5 rounded-2xl bg-card text-card-foreground border border-border group-hover:border-transparent group-hover:bg-muted transition-all duration-300 h-full">
                  {/* Icon */}
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-all duration-300",
                    "bg-gradient-to-br",
                    CONCEPT_ACCENT_COLORS[i % CONCEPT_ACCENT_COLORS.length],
                    "border border-border group-hover:shadow-[0_0_20px_rgba(245,166,35,0.15)]"
                  )}>
                    <span className="text-chat-link group-hover:text-chat-link transition-colors">
                      {getIcon(concept.icon_hint)}
                    </span>
                  </div>

                  {/* Content */}
                  <h3 className="text-sm font-semibold text-foreground mb-1.5 group-hover:text-chat-link transition-colors">
                    {concept.name}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {concept.description}
                  </p>

                  {/* Hover reveal arrow */}
                  <motion.div
                    initial={{ opacity: 0, x: -5 }}
                    animate={hoveredConcept === i ? { opacity: 1, x: 0 } : { opacity: 0, x: -5 }}
                    className="absolute top-5 right-5"
                  >
                    <ChevronRight className="w-4 h-4 text-chat-link/60" />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>


        {/* ═══ SECTION 3: Learning Roadmap ═══ */}
        <motion.section variants={stagger} initial="hidden" animate="show">
          <motion.div variants={fadeUp} className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-secondary border border-sage/15">
              <MapPin className="w-5 h-5 text-chat-success" />
            </div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold">
              Learning <span className="text-chat-link">Roadmap</span>
            </h2>
          </motion.div>

          <div className="relative ml-5">
            {/* Timeline line */}
            <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-indigo-600/30 via-sage/20 to-lavender/10" />

            {data.subtopics.map((topic, index) => {
              const bloomColor = BLOOM_COLORS[topic.bloom_level] || BLOOM_COLORS[1];

              return (
                <motion.div
                  key={topic.name}
                  variants={fadeUp}
                  custom={index}
                  className="relative pl-10 pb-8 last:pb-0 group"
                >
                  {/* Timeline dot */}
                  <div className="absolute left-[-7px] top-2 w-4 h-4 rounded-full border-2 border-study-900 bg-indigo-600/40 group-hover:bg-indigo-600 group-hover:shadow-[0_0_12px_rgba(245,166,35,0.4)] transition-all duration-300" />

                  {/* Step number */}
                  <div className="absolute left-[-28px] top-6 text-[10px] text-muted-foreground font-bold">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  {/* Card */}
                  <div className="p-5 rounded-2xl bg-card text-card-foreground border border-border hover:border-indigo-400/30 hover:bg-muted transition-all duration-300 cursor-default group/card">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-base font-semibold text-foreground group-hover/card:text-chat-link transition-colors">
                        {topic.name}
                      </h3>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap", bloomColor)}>
                        L{topic.bloom_level}: {BLOOM_LABELS[topic.bloom_level]}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">{topic.description}</p>
                    <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-chat-link/40" />
                      {topic.why_important}
                    </p>
                    {topic.prerequisites.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {topic.prerequisites.map((prereq) => (
                          <span key={prereq} className="text-[10px] px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground">
                            Requires: {prereq}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.section>


        {/* ═══ SECTION 4: Real-World Applications ═══ */}
        <motion.section variants={stagger} initial="hidden" animate="show">
          <motion.div variants={fadeUp} className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-secondary border border-lavender/15">
              <Rocket className="w-5 h-5 text-chat-info" />
            </div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold">
              Real-World <span className="text-chat-link">Applications</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.real_world_applications.map((app, i) => (
              <motion.div
                key={app.title}
                variants={fadeUp}
                className="group relative overflow-hidden"
              >
                <div className="p-5 rounded-2xl bg-card text-card-foreground border border-border hover:border-lavender/30 hover:bg-muted transition-all duration-300 h-full">
                  {/* Accent number */}
                  <span className="absolute top-4 right-4 text-4xl font-black text-foreground/[0.03] group-hover:text-foreground/[0.06] transition-colors font-serif">
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary border border-lavender/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Globe className="w-4 h-4 text-chat-info" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-1 group-hover:text-chat-info transition-colors">
                        {app.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{app.description}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>


        {/* ═══ SECTION 5: What Do You Want to Focus On? ═══ */}
        <motion.section
          variants={stagger}
          initial="hidden"
          animate="show"
          className="relative"
        >
          {/* Section glow */}
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[60%] h-20 bg-gradient-to-r from-indigo-600/8 to-emerald-500/8 blur-[50px] pointer-events-none" />

          <motion.div variants={fadeUp} className="text-center mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold mb-2">
              What do you want to <span className="text-chat-link">focus on</span>?
            </h2>
            <p className="text-muted-foreground text-sm">Choose your learning approach to get started</p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {data.focus_areas.map((area, i) => {
              const isSelected = selectedFocus === area.name;
              return (
                <motion.button
                  key={area.name}
                  variants={scaleIn}
                  onClick={() => setSelectedFocus(isSelected ? null : area.name)}
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className={cn(
                    "relative p-5 rounded-2xl border text-left transition-all duration-300 group overflow-hidden",
                    isSelected
                      ? "bg-indigo-600/8 border-indigo-400/30 shadow-[0_0_30px_rgba(245,166,35,0.12)]"
                      : "bg-card text-card-foreground border-border hover:border-border hover:bg-muted"
                  )}
                >
                  {/* Selected indicator glow */}
                  {isSelected && (
                    <motion.div
                      layoutId="focusGlow"
                      className="absolute inset-0 bg-gradient-to-br from-indigo-600/5 to-emerald-500/5 rounded-2xl"
                    />
                  )}

                  <div className="relative">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-all duration-300",
                      isSelected
                        ? "bg-secondary border-indigo-400/30 shadow-[0_0_15px_rgba(245,166,35,0.2)]"
                        : "bg-muted border-border group-hover:bg-muted",
                      "border"
                    )}>
                      <span className={cn(
                        "transition-colors",
                        isSelected ? "text-chat-link" : "text-muted-foreground group-hover:text-chat-link/70"
                      )}>
                        {getIcon(area.icon_hint)}
                      </span>
                    </div>

                    <h3 className={cn(
                      "text-sm font-semibold mb-1 transition-colors",
                      isSelected ? "text-chat-link" : "text-foreground group-hover:text-foreground"
                    )}>
                      {area.name}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{area.description}</p>

                    {/* Selected check */}
                    {isSelected && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute top-0 right-0 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center"
                      >
                        <svg className="w-3 h-3 text-study-900" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </motion.div>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.section>

        {/* ═══ SECTION 6: Action Bar ═══ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
        >
          <button
            onClick={() => {
              if (selectedFocus) {
                onStartLearning(data.subject, selectedFocus);
              } else {
                onStartLearning(data.subject, "General");
              }
            }}
            className={cn(
              "relative group overflow-hidden px-8 py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 flex items-center gap-2",
              "bg-primary text-primary-foreground",
              "hover:shadow-[0_0_30px_rgba(245,166,35,0.3)] hover:scale-[1.02]",
              "active:scale-[0.98]"
            )}
          >
            <Play className="w-4 h-4" />
            {selectedFocus ? `Start: ${selectedFocus}` : "Start Learning"}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onStartQuiz}
            className="px-6 py-3 rounded-xl border border-border hover:border-indigo-400/30 hover:bg-muted transition-all text-sm flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Brain className="w-4 h-4" />
            Take a Quiz First
          </button>
        </motion.div>
      </div>
    </div>
  );
}
