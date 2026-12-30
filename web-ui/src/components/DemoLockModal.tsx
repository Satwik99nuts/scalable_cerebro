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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="bg-card text-card-foreground border border-border rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl shadow-slate-200/50 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary border border-border flex items-center justify-center mb-5 relative">
                <Lock className="w-8 h-8 text-chat-link" />
                <Crown className="w-4 h-4 text-chat-warning absolute -bottom-1 -right-1 drop-shadow-md" />
              </div>
              
              <h3 className="text-2xl font-[family-name:var(--font-heading)] font-bold text-foreground mb-2">
                Unlock Full Access
              </h3>
              
              <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
                You&apos;re in Demo Mode. To chat with the AI tutor, generate custom flashcards, or upload your own documents, please create a free account.
              </p>
              
              <div className="w-full space-y-3">
                <Link
                  href="/sign-up"
                  className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-all shadow-md shadow-indigo-200/50 flex items-center justify-center gap-2"
                >
                  Create Free Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                
                <button
                  onClick={onClose}
                  className="w-full py-3 rounded-xl bg-secondary text-chat-link font-semibold hover:bg-muted transition-all"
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
