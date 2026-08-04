"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Inbox, Sparkles, Crown, X, Zap, Brain, HelpCircle } from "lucide-react";
import { API_BASE, safeFetch } from "@/lib/api";

interface FlashcardData {
  id: number;
  front: string;
  back: string;
  topic_id: number | null;
  due: string | null;
  reps: number;
  state: number;
}

const FREE_LIMIT = 5;

const RATINGS = [
  { key: "again", label: "Again", color: "bg-red-500/15 text-red-300 border-red-500/25 hover:bg-red-500/25" },
  { key: "hard", label: "Hard", color: "bg-indigo-500/15 text-indigo-400 border-amber-500/25 hover:bg-indigo-500/25" },
  { key: "good", label: "Good", color: "bg-emerald-500/15 text-emerald-600 border-sage/25 hover:bg-emerald-500/25" },
  { key: "easy", label: "Easy", color: "bg-indigo-600/15 text-indigo-600 border-indigo-400/25 hover:bg-indigo-600/25" },
];

const QUESTION_TYPES = [
  { key: "short", label: "Short", icon: Zap, desc: "Quick recall facts" },
  { key: "long", label: "Detailed", icon: Brain, desc: "In-depth explanations" },
  { key: "tricky", label: "Tricky", icon: HelpCircle, desc: "Thought-provoking" },
];

interface FlashcardViewProps {
  selectedDoc?: string;
  isDemo?: boolean;
  onDemoLockTrigger?: () => void;
}

export default function FlashcardView({ selectedDoc: propSelectedDoc, isDemo = false, onDemoLockTrigger }: FlashcardViewProps) {
  const [cards, setCards] = useState<FlashcardData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<string[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>(propSelectedDoc || "");
  const [generating, setGenerating] = useState(false);

  // Generation options
  const [cardCount, setCardCount] = useState(5);
  const [questionType, setQuestionType] = useState("short");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    safeFetch<{ documents: string[] }>(`${API_BASE}/documents`)
      .then((data) => setDocuments(data?.documents || []))
      .catch((err) => console.error("Failed to fetch documents:", err));
  }, []);

  const fetchDueCards = useCallback(async () => {
    if (isDemo) {
      setCards([
        { id: 1, front: "What is Newton's First Law?", back: "An object remains at rest or in uniform motion unless acted upon by a force.", topic_id: null, due: null, reps: 0, state: 0 },
        { id: 2, front: "What is the formula for kinetic energy?", back: "KE = 1/2 mv^2", topic_id: null, due: null, reps: 0, state: 0 },
        { id: 3, front: "What is the acceleration due to gravity on Earth?", back: "Approximately 9.8 m/s^2", topic_id: null, due: null, reps: 0, state: 0 },
        { id: 4, front: "What does conservation of energy state?", back: "Energy cannot be created or destroyed, only transformed.", topic_id: null, due: null, reps: 0, state: 0 },
        { id: 5, front: "What is the SI unit of force?", back: "Newton (N)", topic_id: null, due: null, reps: 0, state: 0 }
      ]);
      setCurrentIndex(0);
      setIsFlipped(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const url = selectedDoc ? `${API_BASE}/flashcards/due?filename=${encodeURIComponent(selectedDoc)}` : `${API_BASE}/flashcards/due`;
      const data = await safeFetch<{ cards: FlashcardData[] }>(url);
      setCards(data?.cards || []);
      setCurrentIndex(0);
      setIsFlipped(false);
    } catch (err) {
      console.error("Failed to fetch flashcards:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedDoc, isDemo]);

  useEffect(() => {
    fetchDueCards();
  }, [fetchDueCards]);

  const handleCountChange = (value: number) => {
    if (value > FREE_LIMIT) {
      setShowUpgradeModal(true);
      return;
    }
    setCardCount(Math.max(1, Math.min(value, FREE_LIMIT)));
  };

  const handleGenerate = async () => {
    if (isDemo && onDemoLockTrigger) {
      onDemoLockTrigger();
      return;
    }

    if (!selectedDoc) return;
    if (cardCount > FREE_LIMIT) {
      setShowUpgradeModal(true);
      return;
    }

    setGenerating(true);
    try {
      const url = `${API_BASE}/flashcards/generate?filename=${encodeURIComponent(selectedDoc)}&count=${cardCount}&question_type=${questionType}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.status === "upgrade_required") {
          setShowUpgradeModal(true);
          setGenerating(false);
        } else if (data.status === "processing" && data.task_id) {
          const pollStatus = async () => {
            try {
              const statusRes = await fetch(`${API_BASE}/tasks/status/${data.task_id}`);
              if (statusRes.ok) {
                const statusData = await statusRes.json();
                if (statusData.status === "SUCCESS") {
                  await fetchDueCards();
                  setGenerating(false);
                } else if (statusData.status === "FAILURE") {
                  console.error("Background task failed:", statusData.result);
                  setGenerating(false);
                } else {
                  // Keep polling
                  setTimeout(pollStatus, 1000);
                }
              }
            } catch (err) {
              console.error("Polling error:", err);
              setGenerating(false);
            }
          };
          pollStatus();
        } else {
          await fetchDueCards();
          setGenerating(false);
        }
      } else {
        setGenerating(false);
      }
    } catch (err) {
      console.error("Failed to generate cards:", err);
      setGenerating(false);
    }
  };

  const handleRate = async (rating: string) => {
    const card = cards[currentIndex];
    if (!card || reviewingId) return;

    if (!isDemo) {
      setReviewingId(card.id);
      try {
        await fetch(`${API_BASE}/flashcards/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: card.id, rating }),
        });
      } catch (err) {
        console.error("Failed to submit review:", err);
      } finally {
        setReviewingId(null);
      }
    }

    setIsFlipped(false);
    setTimeout(() => {
      if (currentIndex + 1 < cards.length) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setCards([]);
      }
    }, 300);
  };

  const currentCard = cards[currentIndex];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 h-full flex flex-col items-center relative overflow-y-auto scrollbar-hide">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-3xl font-bold">
              <span className="text-gradient">Flashcard</span> Review
            </h2>
            <p className="text-slate-400 mt-1">
              {cards.length > 0
                ? `${currentIndex + 1} of ${cards.length} cards due`
                : "No cards due for review"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {documents.length > 0 && (
              <select
                value={selectedDoc}
                onChange={(e) => setSelectedDoc(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-400/50"
                style={{ color: "black", background: "white" }}
              >
                <option value="">All Topics</option>
                {documents.map((doc) => (
                  <option key={doc} value={doc}>{doc}</option>
                ))}
              </select>
            )}
            <button
              onClick={fetchDueCards}
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 hover:border-indigo-400/20 transition-all"
              title="Refresh"
            >
              <RotateCcw className="w-5 h-5 text-slate-500" />
            </button>
          </div>
        </div>

        {!currentCard ? (
          /* Empty State → Generation Panel */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="w-20 h-20 rounded-full bg-white border border-slate-200 flex items-center justify-center mb-6">
              <Inbox className="w-10 h-10 text-slate-900/15" />
            </div>
            <h3 className="text-2xl font-semibold text-slate-500 mb-2">All caught up!</h3>
            <p className="text-slate-400 max-w-sm mb-8">
              No flashcards are due right now. Generate new cards from your documents below.
            </p>

            {selectedDoc && (
              <div className="w-full max-w-md space-y-6">
                {/* Question Type Selector */}
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-widest mb-3 font-semibold">Question Style</p>
                  <div className="grid grid-cols-3 gap-2">
                    {QUESTION_TYPES.map((qt) => {
                      const Icon = qt.icon;
                      const isActive = questionType === qt.key;
                      return (
                        <button
                          key={qt.key}
                          onClick={() => setQuestionType(qt.key)}
                          className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all duration-200 ${
                            isActive
                              ? "bg-indigo-600/10 border-indigo-400/40 shadow-[0_0_15px_rgba(217,166,55,0.1)]"
                              : "bg-white border-slate-200 hover:bg-slate-50 hover:border-indigo-400/15"
                          }`}
                        >
                          <Icon className={`w-5 h-5 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                          <span className={`text-sm font-medium ${isActive ? "text-indigo-600" : "text-slate-500"}`}>
                            {qt.label}
                          </span>
                          <span className="text-[10px] text-slate-300">{qt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card Count Selector */}
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-widest mb-3 font-semibold">Number of Cards</p>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={15}
                      value={cardCount}
                      onChange={(e) => handleCountChange(Number(e.target.value))}
                      className="flex-1 h-2 rounded-full appearance-none cursor-pointer accent-amber-500"
                      style={{
                        background: `linear-gradient(to right, #d9a637 0%, #d9a637 ${((Math.min(cardCount, FREE_LIMIT)) / 15) * 100}%, ${cardCount > FREE_LIMIT ? '#ef4444' : '#2a2418'} ${((Math.min(cardCount, FREE_LIMIT)) / 15) * 100}%, #2a2418 100%)`,
                      }}
                    />
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={cardCount}
                        onChange={(e) => handleCountChange(Number(e.target.value) || 1)}
                        className="w-16 h-10 rounded-xl bg-white border border-slate-200 text-center text-lg font-bold focus:outline-none focus:border-indigo-400/50"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between mt-2 text-[10px] text-slate-300">
                    <span>1</span>
                    <span className="flex items-center gap-1">
                      <Crown className="w-3 h-3 text-indigo-600/40" />
                      Free limit: {FREE_LIMIT}
                    </span>
                  </div>
                </div>

                {/* Generate Button */}
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="w-full px-6 py-3.5 rounded-2xl bg-indigo-600 text-study-900 font-bold hover:bg-indigo-500 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-glow/20"
                >
                  {generating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-study-900 border-t-transparent rounded-full animate-spin" />
                      Generating {cardCount} Cards...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate {cardCount} {QUESTION_TYPES.find(q => q.key === questionType)?.label} Cards
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <>
            {/* Flashcard */}
            <div className="perspective-[1200px] w-full mb-10">
              <motion.div
                onClick={() => setIsFlipped(!isFlipped)}
                className="relative w-full aspect-[3/2] cursor-pointer"
                style={{ transformStyle: "preserve-3d" }}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.5, type: "spring", stiffness: 300, damping: 30 }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 rounded-3xl bg-gradient-to-br from-warm-300 to-warm-100 border border-slate-300 p-8 flex flex-col items-center justify-center shadow-2xl"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <Sparkles className="w-6 h-6 text-indigo-600/40 mb-4" />
                  <p className="text-xs text-slate-300 uppercase tracking-[0.2em] mb-6">Question</p>
                  <p className="text-xl md:text-2xl font-medium text-center leading-relaxed">
                    {currentCard.front}
                  </p>
                  <p className="absolute bottom-5 text-xs text-slate-900/15">Click to reveal answer</p>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 rounded-3xl bg-gradient-to-br from-indigo-600/5 to-emerald-500/5 border border-indigo-400/15 p-8 flex flex-col items-center justify-center shadow-2xl"
                  style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                >
                  <p className="text-xs text-indigo-600/40 uppercase tracking-[0.2em] mb-6">Answer</p>
                  <p className="text-xl md:text-2xl font-medium text-center leading-relaxed">
                    {currentCard.back}
                  </p>
                  <p className="absolute bottom-5 text-xs text-slate-900/15">Rate your recall below</p>
                </div>
              </motion.div>
            </div>

            {/* Rating Buttons */}
            <AnimatePresence>
              {isFlipped && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex gap-3 justify-center w-full"
                >
                  {RATINGS.map((r) => (
                    <button
                      key={r.key}
                      onClick={() => handleRate(r.key)}
                      disabled={reviewingId !== null}
                      className={`px-5 py-2.5 rounded-xl border text-sm font-medium transition-all ${r.color} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {r.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Progress bar */}
            <div className="mt-8 w-full">
              <div className="w-full bg-slate-50 h-1 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
                  className="h-1 bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full"
                />
              </div>
            </div>
          </>
        )}
      </motion.div>

      {/* Upgrade Modal */}
      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-slate-50 border border-slate-300 rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600/15 border border-indigo-400/30 flex items-center justify-center mb-5">
                  <Crown className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Upgrade to <span className="text-gradient">CereBro Pro</span></h3>
                <p className="text-slate-400 text-sm mb-6">
                  Free tier supports up to {FREE_LIMIT} cards per generation. Unlock unlimited flashcards, priority AI, and advanced analytics.
                </p>
                <div className="w-full space-y-3 mb-6">
                  <div className="flex items-center gap-3 text-left text-sm text-slate-500">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Unlimited flashcard generation</span>
                  </div>
                  <div className="flex items-center gap-3 text-left text-sm text-slate-500">
                    <Zap className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Priority AI processing</span>
                  </div>
                  <div className="flex items-center gap-3 text-left text-sm text-slate-500">
                    <Brain className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Advanced spaced repetition analytics</span>
                  </div>
                </div>
                <button
                  className="w-full py-3 rounded-2xl bg-indigo-600 text-study-900 font-bold hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-glow/20"
                  onClick={() => setShowUpgradeModal(false)}
                >
                  Coming Soon — Stay Tuned! 🚀
                </button>
                <button
                  onClick={() => {
                    setCardCount(FREE_LIMIT);
                    setShowUpgradeModal(false);
                  }}
                  className="mt-3 text-xs text-slate-400 hover:text-slate-500 transition-colors"
                >
                  Continue with {FREE_LIMIT} cards instead
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
