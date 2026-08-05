"use client";

import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { SignIn } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { useTheme } from "@/components/ThemeProvider";

export default function LoginPage() {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden font-[family-name:var(--font-body)]">
      {/* Soft background blobs */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary/20 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-accent/20 blur-[80px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-md relative z-10 flex flex-col items-center">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 20 }}
          className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/25 mb-6"
        >
          <GraduationCap className="w-6 h-6 text-primary-foreground" />
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full flex justify-center"
        >
          <SignIn 
            routing="hash" 
            fallbackRedirectUrl="/app" 
            signUpFallbackRedirectUrl="/app" 
            appearance={{
              baseTheme: theme === "dark" ? dark : undefined,
              elements: {
                card: "shadow-xl border border-border bg-card",
                headerTitle: "text-foreground",
                headerSubtitle: "text-study-500",
                formFieldLabel: "text-study-200",
                formFieldInput: "bg-background border-border text-foreground",
                dividerLine: "bg-border",
                dividerText: "text-study-500",
                socialButtonsBlockButton: "border-border text-study-200 hover:bg-study-800",
                footerActionText: "text-study-500",
                footerActionLink: "text-primary hover:text-primary/90",
              }
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
