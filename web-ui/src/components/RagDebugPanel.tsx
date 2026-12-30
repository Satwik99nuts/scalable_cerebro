"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Zap, FileText, BarChart2, Clock, Search, ArrowRight } from "lucide-react";

export interface RagDebug {
  pre_rerank_count: number;
  pre_rerank_order: string[];
  rerank_scores: number[];
  latency_ms: number;
  search_query?: string;
  original_query?: string;
  intent?: string;
}

export interface Citation {
  source: string;
  page: number;
}

interface RagDebugPanelProps {
  debug: RagDebug;
  citations: Citation[];
}

export default function RagDebugPanel({ debug, citations }: RagDebugPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const maxScore = Math.max(...(debug.rerank_scores || [0.001]), 0.001);

  const latencyColor =
    debug.latency_ms < 200
      ? "text-chat-success"
      : debug.latency_ms < 600
      ? "text-chat-warning"
      : "text-chat-danger";

  const wasRewritten =
    debug.search_query &&
    debug.original_query &&
    debug.search_query !== debug.original_query;

  return (
    <div className="mt-2 max-w-[85%] md:max-w-[75%]">
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium
                   bg-secondary border border-border text-chat-link
                   hover:bg-muted hover:text-foreground transition-all duration-200
                   group"
      >
        <Zap size={11} className="group-hover:animate-pulse" />
        <span>RAG Debug</span>
        <span className={`ml-1 ${latencyColor}`}>{debug.latency_ms}ms</span>
        <span className="ml-0.5 text-muted-foreground">·</span>
        <span className="text-muted-foreground">{debug.rerank_scores?.length ?? 0} chunks</span>
        {isOpen ? (
          <ChevronUp size={11} className="ml-1" />
        ) : (
          <ChevronDown size={11} className="ml-1" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 p-3 rounded-xl bg-card border border-border
                            backdrop-blur-xl text-[12px] space-y-3">

              {/* Query rewrite row */}
              {wasRewritten && (
                <div className="space-y-0.5">
                  <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold flex items-center gap-1">
                    <Search size={9} /> Query Rewrite
                  </span>
                  <div className="flex items-start gap-1.5 flex-wrap text-card-foreground">
                    <span className="text-muted-foreground line-through text-[11px]">{debug.original_query}</span>
                    <ArrowRight size={11} className="text-chat-link shrink-0 mt-0.5" />
                    <span className="text-chat-link text-[11px]">{debug.search_query}</span>
                  </div>
                </div>
              )}

              {/* Stats row */}
              <div className="flex items-center gap-4">
                <StatBadge
                  icon={<BarChart2 size={10} />}
                  label="Retrieved"
                  value={`${debug.pre_rerank_count} → ${debug.rerank_scores?.length ?? 0}`}
                />
                <StatBadge
                  icon={<Clock size={10} />}
                  label="Latency"
                  value={`${debug.latency_ms}ms`}
                  valueClass={latencyColor}
                />
                {debug.intent && (
                  <StatBadge
                    icon={<Zap size={10} />}
                    label="Intent"
                    value={debug.intent}
                  />
                )}
              </div>

              {/* Rerank scores */}
              {debug.rerank_scores && debug.rerank_scores.length > 0 && (
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold flex items-center gap-1">
                    <BarChart2 size={9} /> Rerank Scores
                  </span>
                  <div className="space-y-1.5">
                    {debug.rerank_scores.map((score, i) => {
                      const src = citations[i]?.source ?? (debug.pre_rerank_order?.[i] ?? `Chunk ${i + 1}`);
                      const page = citations[i]?.page;
                      const pct = Math.min((score / maxScore) * 100, 100);
                      return (
                        <div key={i} className="space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground truncate max-w-[200px] flex items-center gap-1">
                              <FileText size={9} className="shrink-0 text-muted-foreground" />
                              {src}
                              {page !== undefined && page > 0 && (
                                <span className="text-muted-foreground">p.{page}</span>
                              )}
                            </span>
                            <span className="text-card-foreground font-mono tabular-nums ml-2">
                              {score.toFixed(4)}
                            </span>
                          </div>
                          <div className="h-1 w-full rounded-full bg-muted">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.4, delay: i * 0.05 }}
                              className="h-full rounded-full bg-primary"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pre-rerank order */}
              {debug.pre_rerank_order && debug.pre_rerank_order.length > 0 && (
                <div className="space-y-1">
                  <span className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                    Pre-Rerank Order (Hybrid Search)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {debug.pre_rerank_order.map((src, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded-md bg-secondary border border-border
                                   text-muted-foreground text-[10px] font-mono truncate max-w-[180px]"
                        title={src}
                      >
                        {i + 1}. {src}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatBadge({
  icon,
  label,
  value,
  valueClass = "text-card-foreground",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center gap-1 text-[11px]">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-muted-foreground">{label}:</span>
      <span className={`font-medium ${valueClass}`}>{value}</span>
    </div>
  );
}
