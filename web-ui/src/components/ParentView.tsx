"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, BookCheck, TrendingUp, Clock, ShieldCheck, AlertTriangle } from "lucide-react";
import { API_BASE, safeFetch } from "@/lib/api";

interface ParentData {
  summary: string;
  mastered_topics: number;
  in_progress_topics: number;
  total_study_time_mins: number;
}

interface StudentProfile {
  name: string;
  interests: string[];
  current_subject: string;
  study_streak: number;
}

export default function ParentView({ onDemoLockTrigger, isDemo = false }: { onDemoLockTrigger?: () => void; isDemo?: boolean }) {
  const [data, setData] = useState<ParentData | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isDemo) {
      setData({summary: "Illustrative sample progress. This is not a real account.", mastered_topics:2, in_progress_topics:2, total_study_time_mins: 420});
      setProfile({name:"Sample learner",interests:["science"],current_subject:"Physics 101",study_streak:12});
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const [parentData, profileData] = await Promise.all([
          safeFetch<ParentData>(`${API_BASE}/dashboard/parent`),
          safeFetch<StudentProfile>(`${API_BASE}/student/profile`),
        ]);
        if (parentData) setData(parentData);
        if (profileData) setProfile(profileData);
      } catch (err) {
        console.error("Failed to fetch parent data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isDemo]);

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
        className="max-w-4xl mx-auto"
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 rounded-xl bg-secondary border border-lavender/15">
            <Users className="w-6 h-6 text-chat-info" />
          </div>
          <div>
            <h2 className="font-serif text-3xl font-bold">
              Parent & Teacher <span className="text-chat-link">Dashboard</span>
            </h2>
            <p className="text-muted-foreground">
              Monitoring {profile?.name || "Student"}&apos;s progress in {profile?.current_subject || "Physics"}
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-5 rounded-2xl bg-card text-card-foreground border border-border"
          >
            <div className="flex items-center gap-2 mb-2">
              <BookCheck className="w-4 h-4 text-chat-success" />
              <span className="text-sm text-muted-foreground">Topics Mastered</span>
            </div>
            <p className="text-3xl font-bold text-chat-success">{data?.mastered_topics ?? 0}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-5 rounded-2xl bg-card text-card-foreground border border-border"
          >
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-chat-link" />
              <span className="text-sm text-muted-foreground">In Progress</span>
            </div>
            <p className="text-3xl font-bold text-chat-link">{data?.in_progress_topics ?? 0}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="p-5 rounded-2xl bg-card text-card-foreground border border-border"
          >
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-chat-link" />
              <span className="text-sm text-muted-foreground">Total Study Time</span>
            </div>
            <p className="text-3xl font-bold">
              {data?.total_study_time_mins ?? 0}
              <span className="text-lg text-muted-foreground font-normal ml-1">min</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="p-5 rounded-2xl bg-card text-card-foreground border border-border"
          >
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-chat-info" />
              <span className="text-sm text-muted-foreground">Study Streak</span>
            </div>
            <p className="text-3xl font-bold text-chat-info">
              {profile?.study_streak ?? 0}
              <span className="text-lg text-muted-foreground font-normal ml-1">days</span>
            </p>
          </motion.div>
        </div>

        {/* Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card text-card-foreground border border-border p-6 rounded-2xl mb-6"
        >
          <h3 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-chat-link" />
            Progress Summary
          </h3>
          <p className="text-muted-foreground leading-relaxed">{data?.summary || "No data available yet."}</p>
        </motion.div>

        {/* Student Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-card text-card-foreground border border-border p-6 rounded-2xl"
        >
          <h3 className="text-xl font-semibold mb-4">Student Profile</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Name</p>
              <p className="text-foreground font-medium">{profile?.name || "Student"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Current Subject</p>
              <p className="text-foreground font-medium">{profile?.current_subject || "N/A"}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-sm text-muted-foreground mb-2">Interests</p>
              <div className="flex flex-wrap gap-2">
                {(profile?.interests || []).length > 0 ? (
                  profile!.interests.map((interest) => (
                    <span
                      key={interest}
                      className="px-3 py-1 text-sm rounded-full bg-secondary border border-lavender/15 text-chat-info"
                    >
                      {interest}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground text-sm">No interests set</span>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
