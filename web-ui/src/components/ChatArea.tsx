"use client";

import { motion } from "framer-motion";
import { User, Copy, Check } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import RagDebugPanel, { RagDebug, Citation } from "@/components/RagDebugPanel";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ragDebug?: RagDebug;
  citations?: Citation[];
}

interface ChatAreaProps {
  messages: Message[];
  isGenerating: boolean;
}

export default function ChatArea({ messages, isGenerating }: ChatAreaProps) {
  return (
    <div className="flex-1 w-full max-w-4xl mx-auto overflow-y-auto px-4 pt-8 pb-4 scrollbar-hide">
      <div className="space-y-6 flex flex-col justify-end">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-4 max-w-[85%]"
          >
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-50 border border-indigo-400/20 shadow-[0_0_10px_rgba(245,166,35,0.12)] flex items-center justify-center mt-1">
              <span className="text-[10px] text-indigo-600 font-semibold">CB</span>
            </div>
            
            <div className="glass-panel px-5 py-3.5 rounded-2xl rounded-tl-sm self-start flex items-center gap-1.5 h-12">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0 }}
                className="w-1.5 h-1.5 rounded-full bg-indigo-600 shadow-[0_0_8px_rgba(245,166,35,0.6)]"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0.2 }}
                className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(124,185,139,0.6)]"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, delay: 0.4 }}
                className="w-1.5 h-1.5 rounded-full bg-lavender shadow-[0_0_8px_rgba(167,139,250,0.6)]"
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  // Detect study group agent messages
  const isProfessorMsg = !isUser && message.content.includes("🎓 **Professor**");
  const isPeerMsg = !isUser && message.content.includes("🙋 **Peer**");
  const isStudyGroupMsg = isProfessorMsg || isPeerMsg;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine avatar style based on message type
  const getAvatarStyle = () => {
    if (isStudyGroupMsg) {
      return "bg-gradient-to-br from-purple-600/30 to-blue-600/30 border border-purple-400/30 shadow-[0_0_10px_rgba(168,85,247,0.15)]";
    }
    return "bg-slate-50 border border-indigo-400/20 shadow-[0_0_10px_rgba(245,166,35,0.12)]";
  };

  const getAvatarLabel = () => {
    if (isStudyGroupMsg) return "SG";
    return "CB";
  };

  const getAvatarTextColor = () => {
    if (isStudyGroupMsg) return "text-violet-500";
    return "text-indigo-600";
  };

  return (
    <div className="w-full">
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={cn(
        "flex items-start gap-4 w-full",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className={cn("flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1", getAvatarStyle())}>
          <span className={cn("text-[10px] font-semibold", getAvatarTextColor())}>{getAvatarLabel()}</span>
        </div>
      )}

      <div className="group relative max-w-[85%] md:max-w-[75%]">
        <div
          className={cn(
            "px-5 py-3.5 text-[15px] leading-relaxed",
            isUser
              ? "rounded-2xl rounded-tr-sm bg-indigo-600/8 border border-indigo-400/10 backdrop-blur-xl"
              : "rounded-2xl rounded-tl-sm glass-panel"
          )}
        >
          {isUser ? (
            message.content
          ) : (
            <div className="prose prose-invert prose-sm md:prose-base max-w-none break-words
                         prose-p:leading-relaxed prose-pre:bg-slate-50 prose-pre:border prose-pre:border-slate-200
                         prose-a:text-indigo-600 hover:prose-a:text-indigo-500 transition-colors">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Copy button appears on hover */}
        <div
          className={cn(
            "absolute top-2 transition-opacity duration-200 opacity-0 group-hover:opacity-100",
            isUser ? "-left-10" : "-right-10"
          )}
        >
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-400 hover:text-slate-900 transition-all shadow-md"
            title="Copy"
          >
            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-emerald-500 flex items-center justify-center mt-1 border border-white/20 shadow-[0_0_10px_rgba(245,166,35,0.25)]">
          <span className="text-[10px] font-bold text-study-900">S</span>
        </div>
      )}
    </motion.div>

    {/* RAG Debug Panel — only shown for assistant messages that have debug data */}
    {!isUser && message.ragDebug && (
      <div className="pl-12 mt-1">
        <RagDebugPanel debug={message.ragDebug} citations={message.citations ?? []} />
      </div>
    )}
    </div>
  );
}
