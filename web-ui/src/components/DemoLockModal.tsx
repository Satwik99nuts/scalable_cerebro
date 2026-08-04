"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Lock, Crown, ArrowRight, X } from "lucide-react";
import Link from "next/link";

interface DemoLockModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DemoLockModal({ isOpen, onClose }: DemoLockModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="bg-warm-200 border border-warm-border-strong rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-warm-300 transition-colors"
            >
              <X className="w-5 h-5 text-foreground/40" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-glow/15 border border-amber-glow/30 flex items-center justify-center mb-5 relative">
                <Lock className="w-8 h-8 text-amber-glow" />
                <Crown className="w-4 h-4 text-amber-400 absolute -bottom-1 -right-1 drop-shadow-md" />
              </div>
              
              <h3 className="text-2xl font-bold mb-2">
                Unlock <span className="text-gradient">Full Access</span>
              </h3>
              
              <p className="text-foreground/50 text-sm mb-6 leading-relaxed">
                You are currently in Demo Mode. To chat with the AI tutor, generate custom flashcards, or upload your own documents, please create a free account.
              </p>
              
              <div className="w-full space-y-3">
                <Link
                  href="/login"
                  className="w-full py-3.5 rounded-2xl bg-amber-glow text-study-900 font-bold hover:bg-amber-bright transition-all shadow-lg shadow-amber-glow/20 flex items-center justify-center gap-2"
                >
                  Create Free Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                
                <button
                  onClick={onClose}
                  className="w-full py-3 rounded-2xl bg-warm-300 text-foreground/70 font-semibold hover:bg-warm-400 hover:text-foreground transition-all"
                >
                  Keep Exploring Demo
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
