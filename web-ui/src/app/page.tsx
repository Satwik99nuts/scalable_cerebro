"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen, Brain, Users, Sparkles, Upload, BarChart3, ArrowRight, GraduationCap } from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

const features = [
  { title: "AI Tutor Chat", desc: "Ask anything about your documents and get cited, accurate answers instantly.", icon: Brain, color: "bg-indigo-50 text-indigo-600" },
  { title: "Smart Flashcards", desc: "Auto-generated cards from your notes with spaced repetition built in.", icon: BookOpen, color: "bg-emerald-50 text-emerald-600" },
  { title: "Adaptive Quizzes", desc: "Diagnostic assessments that find your weak spots and help you grow.", icon: Sparkles, color: "bg-violet-50 text-violet-600" },
  { title: "Learning Paths", desc: "Dynamic syllabi that adapt to your mastery level in real-time.", icon: BarChart3, color: "bg-amber-50 text-amber-600" },
  { title: "Upload Anything", desc: "PDFs, textbooks, lecture notes — CereBro understands them all.", icon: Upload, color: "bg-rose-50 text-rose-600" },
  { title: "Study Groups", desc: "Discuss concepts with AI 'Professor' and 'Peer' agents.", icon: Users, color: "bg-cyan-50 text-cyan-600" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-y-auto font-[family-name:var(--font-body)]">
      {/* Navbar */}
      <nav className="w-full px-6 md:px-12 py-4 flex justify-between items-center bg-white/80 backdrop-blur-lg sticky top-0 z-50 border-b border-slate-100">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-200">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-[family-name:var(--font-heading)] font-bold text-xl tracking-tight text-slate-900">CereBro</span>
        </Link>
        <div className="flex gap-3">
          <Link href="/app?demo=true" className="px-5 py-2.5 text-sm font-medium rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all">
            Try Demo
          </Link>
          <Link href="/login" className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200">
            Log In
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 md:px-12 pt-24 pb-20 max-w-5xl mx-auto flex flex-col items-center text-center">
        {/* Soft gradient blob */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-gradient-to-br from-indigo-100/60 via-violet-100/40 to-transparent blur-[80px] rounded-full pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-sm font-medium mb-8"
        >
          <Sparkles className="w-4 h-4" />
          Your AI-powered study companion
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative text-5xl md:text-6xl lg:text-7xl font-[family-name:var(--font-heading)] font-bold tracking-tight mb-6 leading-[1.1]"
        >
          Study smarter,{" "}
          <span className="text-indigo-600">not harder.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative text-lg md:text-xl text-slate-500 max-w-2xl mb-10 leading-relaxed"
        >
          Upload your documents and notes. CereBro creates personalized learning paths, flashcards, quizzes, and an interactive tutor — all tailored to you.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="relative flex flex-col sm:flex-row gap-3"
        >
          <Link href="/login" className="group px-7 py-3.5 text-base font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200/50 flex items-center gap-2">
            Get Started Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link href="/app?demo=true" className="px-7 py-3.5 text-base font-semibold rounded-xl bg-white text-slate-700 hover:bg-slate-50 transition-all border border-slate-200 shadow-sm">
            Try the Demo
          </Link>
        </motion.div>
      </section>

      {/* Features Bento Grid */}
      <section className="px-6 md:px-12 py-20 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-[family-name:var(--font-heading)] font-bold text-slate-900 mb-3">Everything you need to ace it</h2>
          <p className="text-slate-500 text-lg">A complete study ecosystem powered by AI.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="group p-6 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-100/50 transition-all duration-300 cursor-default"
            >
              <div className={`w-11 h-11 rounded-xl ${feat.color} flex items-center justify-center mb-4`}>
                <feat.icon className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-[family-name:var(--font-heading)] font-semibold text-slate-900 mb-2">{feat.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it Works */}
      <section className="px-6 md:px-12 py-20 max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="flex-1"
          >
            <h2 className="text-3xl md:text-4xl font-[family-name:var(--font-heading)] font-bold text-slate-900 mb-5">
              Powered by your{" "}
              <span className="text-indigo-600">own documents</span>
            </h2>
            <p className="text-lg text-slate-500 mb-6 leading-relaxed">
              CereBro uses <strong className="text-slate-700">Retrieval-Augmented Generation</strong> to anchor every answer directly to your source material. No hallucinations — just facts from your notes.
            </p>
            <ul className="space-y-4">
              {[
                { label: "Semantic Chunking", desc: "Intelligently parses PDFs into meaningful conceptual blocks." },
                { label: "Vector Retrieval", desc: "Finds the exact paragraphs relevant to your questions." },
                { label: "Source Citations", desc: "Every answer links back to your documents." },
              ].map((item, i) => (
                <motion.li
                  key={item.label}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 + 0.2, duration: 0.4 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 text-sm font-bold">✓</div>
                  <div>
                    <span className="font-semibold text-slate-800">{item.label}:</span>{" "}
                    <span className="text-slate-500">{item.desc}</span>
                  </div>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex-1 w-full bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm"
          >
            <div className="space-y-3">
              <div className="h-3 w-1/3 bg-slate-200 rounded-full" />
              <div className="h-3 w-3/4 bg-slate-200 rounded-full" />
              <div className="h-3 w-2/3 bg-slate-200 rounded-full" />
              <div className="my-5 border-t border-slate-200" />
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <Brain className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="flex-1 bg-white rounded-xl p-4 border border-slate-100 text-sm text-slate-600">
                  <span className="text-indigo-500 font-mono text-xs mb-1.5 block">📄 Lecture_Notes.pdf — Page 4</span>
                  &quot;According to your document, the mitochondria is the powerhouse of the cell because...&quot;
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 md:px-12 py-20 max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="p-10 rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100"
        >
          <h2 className="text-2xl md:text-3xl font-[family-name:var(--font-heading)] font-bold text-slate-900 mb-3">Ready to level up your studying?</h2>
          <p className="text-slate-500 mb-6">Join thousands of students who study smarter with CereBro.</p>
          <Link href="/login" className="inline-flex items-center gap-2 px-7 py-3.5 text-base font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200/50">
            Start Learning Free
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="px-6 md:px-12 py-8 border-t border-slate-100 text-center text-slate-400 text-sm">
        <p>CereBro is an AI study companion. Like all AI, it can make mistakes. Always verify critical information.</p>
      </footer>
    </div>
  );
}
