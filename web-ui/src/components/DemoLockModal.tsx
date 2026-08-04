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
            className="bg-white border border-slate-200 rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl shadow-slate-200/50 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-5 relative">
                <Lock className="w-8 h-8 text-indigo-600" />
                <Crown className="w-4 h-4 text-indigo-400 absolute -bottom-1 -right-1 drop-shadow-md" />
              </div>
              
              <h3 className="text-2xl font-[family-name:var(--font-heading)] font-bold text-slate-900 mb-2">
                Unlock Full Access
              </h3>
              
              <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                You&apos;re in Demo Mode. To chat with the AI tutor, generate custom flashcards, or upload your own documents, please create a free account.
              </p>
              
              <div className="w-full space-y-3">
                <Link
                  href="/login"
                  className="w-full py-3.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200/50 flex items-center justify-center gap-2"
                >
                  Create Free Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
                
                <button
                  onClick={onClose}
                  className="w-full py-3 rounded-xl bg-slate-100 text-slate-600 font-semibold hover:bg-slate-200 transition-all"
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
