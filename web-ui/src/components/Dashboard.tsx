"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Clock, Flame, BookOpen, Award, BarChart3 } from "lucide-react";
import { API_BASE, safeFetch } from "@/lib/api";

interface ProgressData {
  mastery: Record<string, number>;
  study_streak: number;
  total_study_time: number;
  subject: string;
}

const getMasteryColor = (score: number) => {
  if (score >= 0.8) return "from-sage to-emerald-500-bright";
  if (score >= 0.5) return "from-indigo-600 to-amber-bright";
  if (score > 0) return "from-indigo-500 to-orange-400";
  return "from-gray-600 to-gray-500";
};

const getMasteryLabel = (score: number) => {
  if (score >= 0.8) return "Mastered";
  if (score >= 0.5) return "In Progress";
  if (score > 0) return "Developing";
  return "Not Started";
};

export default function Dashboard({ isDemo = false, onDemoLockTrigger }: { isDemo?: boolean; onDemoLockTrigger?: () => void; }) {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<string[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("");

  useEffect(() => {
    safeFetch<{ documents: string[] }>(`${API_BASE}/documents`)
      .then((data) => setDocuments(data?.documents || []))
      .catch((err) => console.error("Failed to fetch documents:", err));
  }, []);

  useEffect(() => {
    if (isDemo) {
      setProgress({
        mastery: {
          "Newton's First Law": 1.0,
          "Kinematics": 0.85,
          "Work and Energy": 0.6,
          "Thermodynamics": 0.3
        },
        study_streak: 12,
        total_study_time: 25200, // 420 mins * 60
        subject: "Physics 101"
      });
      setLoading(false);
      return;
    }

    const fetchProgress = async () => {
      try {
        setLoading(true);
        const url = selectedDoc ? `${API_BASE}/dashboard/progress?filename=${encodeURIComponent(selectedDoc)}` : `${API_BASE}/dashboard/progress`;
        const data = await safeFetch<ProgressData>(url);
        if (data) setProgress(data);
      } catch (err) {
        console.error("Failed to fetch dashboard:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProgress();
  }, [selectedDoc, isDemo]);

  const masteryEntries = Object.entries(progress?.mastery || {});
  const avgMastery = masteryEntries.length > 0
    ? masteryEntries.reduce((sum, [, v]) => sum + v, 0) / masteryEntries.length
    : 0;
  const masteredCount = masteryEntries.filter(([, v]) => v >= 0.8).length;
  const totalStudyMins = progress?.total_study_time
    ? Math.round(progress.total_study_time / 60)
    : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 h-full overflow-y-auto scrollbar-hide">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl font-bold mb-1">
              Progress <span className="text-gradient">Dashboard</span>
            </h2>
            <p className="text-slate-400">{progress?.subject || "General Overview"}</p>
          </div>
          {documents.length > 0 && (
            <select
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-400/50 min-w-[200px]"
              style={{ color: "black", background: "white" }}
            >
              <option value="">General Overview</option>
              {documents.map((doc) => (
                <option key={doc} value={doc}>{doc}</option>
              ))}
            </select>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400/20 transition-colors group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl bg-indigo-600/10 group-hover:bg-indigo-600/15 transition-colors">
                <BarChart3 className="w-5 h-5 text-indigo-600" />
              </div>
              <span className="text-sm text-slate-400">Overall Mastery</span>
            </div>
            <p className="text-3xl font-bold">{Math.round(avgMastery * 100)}%</p>
            <div className="w-full bg-slate-50 h-1.5 rounded-full mt-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${avgMastery * 100}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="bg-gradient-to-r from-indigo-600 to-emerald-500 h-1.5 rounded-full"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-lavender/20 transition-colors group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl bg-lavender/10 group-hover:bg-lavender/15 transition-colors">
                <Flame className="w-5 h-5 text-violet-500" />
              </div>
              <span className="text-sm text-slate-400">Study Streak</span>
            </div>
            <p className="text-3xl font-bold">
              {progress?.study_streak || 0}
              <span className="text-lg text-slate-400 font-normal ml-1">days</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-sage/20 transition-colors group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 group-hover:bg-emerald-500/15 transition-colors">
                <Award className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="text-sm text-slate-400">Topics Mastered</span>
            </div>
            <p className="text-3xl font-bold">
              {masteredCount}
              <span className="text-lg text-slate-400 font-normal ml-1">/ {masteryEntries.length || "–"}</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-amber-bright/20 transition-colors group"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 group-hover:bg-indigo-500/15 transition-colors">
                <Clock className="w-5 h-5 text-indigo-500" />
              </div>
              <span className="text-sm text-slate-400">Study Time</span>
            </div>
            <p className="text-3xl font-bold">
              {totalStudyMins}
              <span className="text-lg text-slate-400 font-normal ml-1">min</span>
            </p>
          </motion.div>
        </div>

        {/* Topic Mastery Breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-xl font-semibold">Topic Mastery Breakdown</h3>
          </div>

          {masteryEntries.length === 0 ? (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-slate-900/15 mx-auto mb-4" />
              <p className="text-slate-400 text-lg mb-2">No mastery data yet</p>
              <p className="text-slate-300 text-sm">Take a diagnostic quiz to get started!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {masteryEntries.map(([topic, score], index) => (
                <motion.div
                  key={topic}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors">{topic}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${
                        score >= 0.8 ? "border-sage/30 text-emerald-600 bg-emerald-500/10" :
                        score >= 0.5 ? "border-indigo-400/30 text-indigo-600 bg-indigo-600/10" :
                        score > 0 ? "border-indigo-200 text-indigo-500 bg-indigo-500/10" :
                        "border-slate-200 text-slate-400 bg-white"
                      }`}>
                        {getMasteryLabel(score)}
                      </span>
                      <span className="text-sm text-slate-400 w-10 text-right">{Math.round(score * 100)}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-50 h-2 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.1 * index, ease: "easeOut" }}
                      className={`h-2 rounded-full bg-gradient-to-r ${getMasteryColor(score)}`}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
