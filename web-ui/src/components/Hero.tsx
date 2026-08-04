"use client";

import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Upload, Search, BookOpen, ArrowRight, Brain, Lightbulb, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

const TOPIC_SUGGESTIONS = [
  {
    icon: <Brain className="w-5 h-5 text-indigo-600" />,
    title: "Assess My Knowledge",
    description: "Take a diagnostic quiz to find gaps",
    action: "diagnostic quiz",
  },
  {
    icon: <Lightbulb className="w-5 h-5 text-emerald-600" />,
    title: "Explain a Concept",
    description: "e.g., Newton's Third Law, Photosynthesis",
    action: "explain",
  },
  {
    icon: <FileText className="w-5 h-5 text-violet-600" />,
    title: "Review Flashcards",
    description: "Practice your due flashcards today",
    action: "flashcard",
  },
  {
    icon: <BookOpen className="w-5 h-5 text-amber-600" />,
    title: "Continue My Roadmap",
    description: "Resume your personalized learning path",
    action: "learning",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
};

export default function Hero({ onSelectPrompt, onFileUpload, onExploreSubject, isDemo, onDemoLockTrigger }: { onSelectPrompt: (prompt: string) => void; onFileUpload?: (files: FileList) => void; onExploreSubject?: (subject: string) => void, isDemo?: boolean, onDemoLockTrigger?: () => void }) {
  const [subjectInput, setSubjectInput] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubjectSubmit = () => {
    if (isDemo && onDemoLockTrigger) {
      onDemoLockTrigger();
      return;
    }
    if (subjectInput.trim()) {
      if (onExploreSubject) {
        onExploreSubject(subjectInput.trim());
      } else {
        onSelectPrompt(`I want to study ${subjectInput.trim()}. Give me an overview and help me build a learning roadmap.`);
      }
      setSubjectInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubjectSubmit();
  };

  const handleFiles = useCallback((files: FileList | null) => {
    if (isDemo && onDemoLockTrigger) {
      onDemoLockTrigger();
      return;
    }
    if (!files || files.length === 0) return;
    if (onFileUpload) {
      onFileUpload(files);
    } else {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }
      fetch("http://127.0.0.1:8000/upload", { method: "POST", body: formData })
        .then((res) => {
          if (res.ok) {
            const names = Array.from(files).map((f) => f.name).join(", ");
            alert(`Successfully uploaded: ${names}`);
          } else {
            alert("Upload failed.");
          }
        })
        .catch(() => alert("Upload failed — is the backend running?"));
    }
  }, [onFileUpload, isDemo, onDemoLockTrigger]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-4xl mx-auto">
      {/* Hero Title */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center mb-10"
      >
        <h1 className="font-[family-name:var(--font-heading)] text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-slate-900">
          What would you like to{" "}
          <span className="text-indigo-600">study</span>
          <span className="text-indigo-600">?</span>
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
          Upload your study material or pick a subject to create a personalized learning roadmap.
        </p>
      </motion.div>

      {/* Upload + Subject Entry Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-10"
      >
        {/* PDF Upload Dropzone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 group min-h-[160px]",
            isDragOver
              ? "border-indigo-400 bg-indigo-50 shadow-lg shadow-indigo-100/50"
              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 hover:shadow-md hover:shadow-slate-100/50"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.txt,.md,.csv,.json,.docx"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className={cn(
            "p-3 rounded-xl mb-3 transition-colors",
            isDragOver ? "bg-indigo-100" : "bg-slate-100 group-hover:bg-indigo-50"
          )}>
            <Upload className={cn("w-7 h-7 transition-colors", isDragOver ? "text-indigo-600" : "text-slate-400 group-hover:text-indigo-500")} />
          </div>
          <p className="text-sm font-medium text-slate-700 mb-1">Upload Study Material</p>
          <p className="text-xs text-slate-400">PDF, TXT, DOCX, MD — drag & drop or click</p>
        </div>

        {/* Subject Input */}
        <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-slate-200 bg-white min-h-[160px]">
          <div className="p-3 rounded-xl bg-slate-100 mb-3">
            <Search className="w-7 h-7 text-slate-400" />
          </div>
          <p className="text-sm font-medium text-slate-700 mb-3">Or enter a subject</p>
          <div className="flex w-full gap-2">
            <input
              type="text"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g., Quantum Physics, Organic Chemistry..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all"
            />
            <button
              onClick={handleSubjectSubmit}
              disabled={!subjectInput.trim()}
              className={cn(
                "p-2.5 rounded-xl transition-all duration-300",
                subjectInput.trim()
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200/50 hover:bg-indigo-700 hover:scale-105"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              )}
            >
              <ArrowRight size={20} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Demo Section */}
      {isDemo && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full mb-10 p-6 rounded-2xl bg-indigo-50 border border-indigo-100 text-center"
        >
          <h2 className="text-xl font-[family-name:var(--font-heading)] font-bold text-slate-900 mb-2">Welcome to the Demo!</h2>
          <p className="text-slate-500 mb-4 max-w-xl mx-auto">
            Try a pre-configured sample session to see CereBro in action without uploading any documents.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => onSelectPrompt("I want to study Physics 101 with a focus on 'Newton's Laws'. Give me a comprehensive introduction and guide me through the key concepts step by step.")}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-medium transition-colors shadow-sm"
            >
              🚀 Start Sample Physics 101 Session
            </button>
            <button
              onClick={() => onSelectPrompt("quiz")}
              className="px-5 py-2.5 rounded-xl bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium transition-colors border border-slate-200"
            >
              🎯 Try an Example Quiz
            </button>
          </div>
        </motion.div>
      )}

      {/* Quick Start Suggestions */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full"
      >
        {TOPIC_SUGGESTIONS.map((item, i) => (
          <motion.button
            key={i}
            variants={itemVariants}
            onClick={() => onSelectPrompt(item.title + " " + item.description.toLowerCase())}
            whileHover={{ y: -3, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="group relative flex items-center gap-4 p-4 text-left rounded-xl bg-white hover:bg-slate-50 transition-all border border-slate-100 hover:border-slate-200 hover:shadow-md hover:shadow-slate-100/50"
          >
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 group-hover:border-slate-200 transition-colors flex-shrink-0">
              {item.icon}
            </div>
            <div>
              <h3 className="text-slate-800 font-medium text-sm mb-0.5 group-hover:text-indigo-600 transition-colors">
                {item.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-1">
                {item.description}
              </p>
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
