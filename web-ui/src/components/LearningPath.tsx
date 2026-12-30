"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { MapPin, CheckCircle2, Circle, Lock, ChevronRight, BookOpen, Loader2, MessageSquareShare } from "lucide-react";
import { API_BASE, safeFetch } from "@/lib/api";

interface PathTopic {
  name: string;
  status: string; // "mastered" | "in-progress" | "not-started"
  score: number;
  description: string;
  bloom_level: number;
}

interface PathData {
  path: PathTopic[];
  subject: string;
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; dotColor: string; label: string }> = {
  mastered: {
    icon: <CheckCircle2 className="w-5 h-5" />,
    color: "text-chat-success",
    dotColor: "bg-emerald-500 border-sage-bright shadow-[0_0_10px_rgba(124,185,139,0.3)]",
    label: "Mastered",
  },
  "in-progress": {
    icon: <BookOpen className="w-5 h-5" />,
    color: "text-chat-link",
    dotColor: "bg-indigo-600 border-amber-bright shadow-[0_0_10px_rgba(245,166,35,0.3)]",
    label: "In Progress",
  },
  "not-started": {
    icon: <Circle className="w-5 h-5" />,
    color: "text-muted-foreground",
    dotColor: "bg-foreground/15 border-foreground/25",
    label: "Not Started",
  },
};

const bloomLabels: Record<number, string> = {
  1: "Remember",
  2: "Understand",
  3: "Apply",
  4: "Analyze",
  5: "Evaluate",
  6: "Create",
};

interface LearningPathProps {
  onTopicSelect?: (topic: string, documentName: string) => void;
  isDemo?: boolean;
}

export default function LearningPath({ onTopicSelect, isDemo = false }: LearningPathProps) {
  const [data, setData] = useState<PathData | null>(null);
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<string[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");

  useEffect(() => {
    if (isDemo) return;
    safeFetch<{ documents: string[] }>(`${API_BASE}/documents`)
      .then((data) => setDocuments(data?.documents || []))
      .catch((err) => console.error("Failed to fetch documents:", err));
  }, [isDemo]);

  useEffect(() => {
    if (isDemo) {
      setData({
        subject: "Physics 101",
        path: [
          { name: "Newton's First Law", status: "mastered", score: 1.0, description: "Understand the concept of inertia and net forces.", bloom_level: 2 },
          { name: "Kinematics", status: "mastered", score: 0.85, description: "Calculate velocity and acceleration in 1D motion.", bloom_level: 3 },
          { name: "Work and Energy", status: "in-progress", score: 0.6, description: "Learn about kinetic and potential energy conservation.", bloom_level: 3 },
          { name: "Thermodynamics", status: "not-started", score: 0.0, description: "Study heat transfer and the laws of thermodynamics.", bloom_level: 4 },
          { name: "Quantum Mechanics", status: "not-started", score: 0.0, description: "Introduction to wave-particle duality and Schrödinger's cat.", bloom_level: 2 }
        ]
      });
      setLoading(false);
      return;
    }

    const fetchPath = async () => {
      setLoading(true);
      try {
        const url = selectedDoc ? `${API_BASE}/learning-path?filename=${encodeURIComponent(selectedDoc)}` : `${API_BASE}/learning-path`;
        const d = await safeFetch<PathData>(url);
        if (d) setData(d);
      } catch (err) {
        console.error("Failed to fetch learning path:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPath();
  }, [selectedDoc, isDemo]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const topics = data?.path || [];

  return (
    <div className="p-6 md:p-8 h-full overflow-y-auto scrollbar-hide">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        {/* Header */}
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold mb-1">
              My <span className="text-chat-link">Learning Path</span>
            </h2>
            <p className="text-muted-foreground">{data?.subject || "General Subject"}</p>
          </div>
          {documents.length > 0 && (
            <select
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              className="bg-card text-card-foreground border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-400/50 min-w-[200px]"

            >
              <option value="">General Subject</option>
              {documents.map((doc) => (
                <option key={doc} value={doc}>{doc}</option>
              ))}
            </select>
          )}
        </div>

        {topics.length === 0 ? (
          <div className="text-center py-20">
            <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground text-lg mb-2">No learning path yet</p>
            <p className="text-muted-foreground text-sm">Take a diagnostic quiz to generate your personalized roadmap.</p>
          </div>
        ) : (
          <div className="relative ml-5">
            {/* Vertical line */}
            <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-indigo-600/25 via-sage/15 to-foreground/5" />

            {topics.map((topic, index) => {
              const config = statusConfig[topic.status] || statusConfig["not-started"];
              const isActive = topic.status === "in-progress";

              return (
                <motion.div
                  key={topic.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * index }}
                  className={`relative pl-10 pb-10 last:pb-0 group`}
                >
                  {/* Dot on timeline */}
                  <div className={`absolute left-[-7px] top-1.5 w-4 h-4 rounded-full border-2 border-study-900 ${config.dotColor} transition-all`} />

                  {/* Card */}
                  <div
                    onClick={() => {
                      if (onTopicSelect) {
                        onTopicSelect(topic.name, selectedDoc);
                      }
                    }}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer hover:border-indigo-400/50 group ${
                      isActive
                        ? "bg-indigo-600/5 border-indigo-400/15 hover:border-indigo-400/30 shadow-[0_0_20px_rgba(245,166,35,0.04)]"
                        : topic.status === "mastered"
                        ? "bg-emerald-500/5 border-sage/10 hover:border-sage/20"
                        : "bg-card text-card-foreground border-border hover:border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={`text-lg font-semibold flex items-center gap-2 ${topic.status === "not-started" ? "text-muted-foreground" : "text-foreground"}`}>
                            {topic.name}
                            <MessageSquareShare className="w-4 h-4 text-transparent group-hover:text-chat-link transition-colors" />
                          </h3>
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed mb-3">{topic.description}</p>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className={`text-xs flex items-center gap-1 ${config.color}`}>
                            {config.icon}
                            {config.label}
                            {topic.score > 0 && ` (${Math.round(topic.score * 100)}%)`}
                          </span>
                          <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full border border-border">
                            Bloom&apos;s L{topic.bloom_level}: {bloomLabels[topic.bloom_level] || "Unknown"}
                          </span>
                        </div>
                      </div>

                      {/* Mastery ring */}
                      {topic.score > 0 && (
                        <div className="relative w-12 h-12 flex-shrink-0">
                          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                            <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,248,235,0.06)" strokeWidth="2.5" />
                            <motion.circle
                              cx="18" cy="18" r="15.9"
                              fill="none"
                              stroke={topic.status === "mastered" ? "#7CB98B" : "#F5A623"}
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeDasharray="100"
                              initial={{ strokeDashoffset: 100 }}
                              animate={{ strokeDashoffset: 100 - topic.score * 100 }}
                              transition={{ duration: 1, delay: 0.1 * index }}
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
                            {Math.round(topic.score * 100)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
