"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Mic, StopCircle, ArrowUp, FileText, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { API_BASE, safeFetch } from "@/lib/api";

interface InputBarProps {
  onSendMessage: (msg: string) => void;
  isGenerating: boolean;
  onStop: () => void;
  attachedDocuments: string[];
  onDocumentToggle: (doc: string | null) => void;
  isSpeaking?: boolean;
  onStopSpeaking?: () => void;
  isDemo?: boolean;
  onDemoLockTrigger?: () => void;
}

export default function InputBar({ onSendMessage, isGenerating, onStop, attachedDocuments, onDocumentToggle, isSpeaking, onStopSpeaking, isDemo, onDemoLockTrigger }: InputBarProps) {
  const [text, setText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showDocPicker, setShowDocPicker] = useState(false);
  const [documents, setDocuments] = useState<string[]>([]);
  const docPickerRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [text]);

  // Fetch documents for the picker — re-fetches every time the dropdown opens
  useEffect(() => {
    if (!showDocPicker || isDemo) return;
    const fetchDocs = async () => {
      try {
        const data = await safeFetch<{ documents: string[] }>(`${API_BASE}/documents`);
        setDocuments(data?.documents || []);
      } catch (error) {
        console.error("Failed to fetch documents", error);
      }
    };
    fetchDocs();
  }, [showDocPicker, isDemo]);

  // Close doc picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (docPickerRef.current && !docPickerRef.current.contains(e.target as Node)) {
        setShowDocPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Browser Speech Recognition — real voice input
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize SpeechRecognition once
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event: any) => {
          let finalTranscript = "";
          let interimTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }
          // Show interim results live, commit final
          if (finalTranscript) {
            setText((prev) => prev + finalTranscript);
          } else if (interimTranscript) {
            // Show interim visually but don't commit yet
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  const toggleVoice = () => {
    if (isDemo && onDemoLockTrigger) {
      onDemoLockTrigger();
      return;
    }

    if (!recognitionRef.current) {
      alert("Speech Recognition is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    const fileNames: string[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      formData.append("files", selectedFiles[i]);
      fileNames.push(selectedFiles[i].name);
    }

    try {
      const response = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        const detail = errData?.detail || response.statusText;
        throw new Error(detail);
      }

      const resData = await response.json();
      const label = fileNames.length === 1
        ? fileNames[0]
        : `${fileNames.length} files (${fileNames.join(", ")})`;

      if (resData.status === "processing" && resData.tasks) {
        // Poll tasks
        let allDone = false;
        while (!allDone) {
          allDone = true;
          for (const t of resData.tasks) {
            const statRes = await fetch(`${API_BASE}/tasks/status/${t.task_id}`);
            if (statRes.ok) {
              const stat = await statRes.json();
              if (stat.status === "FAILURE") {
                console.error(`Upload task failed:`, stat.result);
              }
              if (stat.status !== "SUCCESS" && stat.status !== "FAILURE") {
                allDone = false;
              }
            }
          }
          if (!allDone) {
            await new Promise((r) => setTimeout(r, 1000));
          }
        }
      }

      alert(`Successfully uploaded and indexed ${label}!`);
    } catch (error) {
      console.error("Upload error:", error);
      alert(`Upload failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const triggerFileUpload = () => {
    if (isDemo && onDemoLockTrigger) {
      onDemoLockTrigger();
      return;
    }
    fileInputRef.current?.click();
  };

  const handleSend = () => {
    if (text.trim() && !isGenerating) {
      onSendMessage(text);
      setText("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Build placeholder text based on selected docs
  const placeholder = attachedDocuments.length === 1
    ? `Ask about ${attachedDocuments[0]}...`
    : attachedDocuments.length > 1
    ? `Ask across ${attachedDocuments.length} selected documents...`
    : "Write a message...";

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-6 pt-2 relative">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="chat-composer relative flex flex-col w-full rounded-[1.5rem] bg-card border border-border shadow-sm focus-within:border-primary/50 transition-all duration-300"
      >
        {/* Selected Document Chips */}
        <AnimatePresence>
          {attachedDocuments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="px-5 pt-3 pb-1 flex flex-wrap gap-1.5"
            >
              {attachedDocuments.map((doc) => (
                <span
                  key={doc}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary border border-border text-xs text-chat-link font-medium"
                >
                  <FileText size={12} />
                  {doc}
                  <button
                    onClick={() => onDocumentToggle(doc)}
                    className="ml-1 hover:text-foreground transition-colors"
                    title={`Remove ${doc}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              {/* Clear all */}
              {attachedDocuments.length > 1 && (
                <button
                  onClick={() => onDocumentToggle(null)}
                  className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-full hover:bg-muted transition-colors"
                >
                  Clear all
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-2 px-3 py-2 w-full">
          {/* Hidden File Input — multiple enabled */}
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileUpload}
            accept=".pdf,.txt,.md,.csv,.json,.docx"
            multiple
          />

          {/* Left Action Icon (+) */}
          <div className="shrink-0 pb-[6px]">
            <ActionIconButton
              icon={<Plus size={22} className={isUploading ? "animate-bounce text-primary" : ""} />}
              tooltip="Attach Study Material"
              onClick={triggerFileUpload}
              disabled={isUploading}
            />
          </div>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onClick={() => {
              if (isDemo && onDemoLockTrigger) {
                onDemoLockTrigger();
              }
            }}
            readOnly={isDemo}
            aria-label="Message"
            placeholder={isDemo ? "Log in to ask a question..." : placeholder}
            className={`flex-1 max-h-[200px] min-h-[44px] bg-transparent resize-none outline-none text-foreground placeholder:text-muted-foreground placeholder:opacity-100 pt-[10px] pb-[10px] text-[15px] leading-relaxed scrollbar-hide ${isDemo ? 'cursor-pointer' : ''}`}
            rows={1}
          />

          {/* Right Action Icons */}
          <div className="flex items-center gap-0.5 shrink-0 pb-[6px]">
            
            {isSpeaking && onStopSpeaking && (
              <button
                onClick={onStopSpeaking}
                className="p-2 rounded-full text-chat-danger hover:bg-muted transition-all flex items-center gap-1"
                title="Stop Audio"
              >
                <StopCircle size={20} />
              </button>
            )}
            
            <button
              onClick={toggleVoice}
              className={`p-2 rounded-full transition-all duration-300 ${
                isRecording
                  ? "text-chat-danger hover:bg-muted animate-pulse"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
              title="Toggle Voice Assistant"
            >
              <Mic size={20} />
            </button>

            {/* Document Scope Picker */}
            <div className="relative" ref={docPickerRef}>
              <button
                onClick={() => { if (isDemo) onDemoLockTrigger?.(); else setShowDocPicker(!showDocPicker); }}
                className={cn(
                  "p-2 rounded-full transition-colors flex items-center gap-1",
                  attachedDocuments.length > 0
                    ? "text-chat-link bg-secondary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
                title="Select Documents to Query"
              >
                <ChevronDown size={20} />
              </button>

              <AnimatePresence>
                {showDocPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.95 }}
                    className="absolute bottom-full right-0 mb-2 w-72 max-h-64 overflow-y-auto bg-popover text-popover-foreground border border-border rounded-xl shadow-2xl p-2 z-50"
                  >
                    {/* Clear all option */}
                    <button
                      onClick={() => { onDocumentToggle(null); setShowDocPicker(false); }}
                      className={cn(
                        "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
                        attachedDocuments.length === 0
                          ? "bg-secondary text-chat-link"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      All Documents (Default)
                    </button>
                    {documents.map((doc) => {
                      const isSelected = attachedDocuments.includes(doc);
                      return (
                        <button
                          key={doc}
                          onClick={() => { onDocumentToggle(doc); }}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 truncate",
                            isSelected
                              ? "bg-secondary text-chat-link"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                        >
                          <div className={cn(
                            "w-3.5 h-3.5 rounded border flex-shrink-0 flex items-center justify-center transition-colors",
                            isSelected ? "bg-primary border-primary" : "border-foreground/20"
                          )}>
                            {isSelected && <span className="text-[8px] text-primary-foreground font-bold">✓</span>}
                          </div>
                          <FileText size={14} className="shrink-0" />
                          <span className="truncate">{doc}</span>
                        </button>
                      );
                    })}
                    {documents.length === 0 && (
                      <p className="px-3 py-2 text-xs text-muted-foreground">No documents uploaded yet.</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isGenerating ? (
              <button
                onClick={onStop}
                aria-label="Stop generating"
                className="p-2 ml-1 rounded-full text-foreground hover:bg-muted/50 transition-all"
              >
                <StopCircle size={20} fill="currentColor" className="text-foreground" />
              </button>
            ) : (
              <button
                onClick={handleSend}
                aria-label="Send message"
                disabled={!text.trim()}
                className={`w-9 h-9 ml-1 rounded-full flex items-center justify-center transition-all duration-300 ${
                  text.trim()
                    ? "bg-primary text-primary-foreground hover:scale-105 opacity-100 cursor-pointer"
                    : "bg-muted text-muted-foreground/30 cursor-not-allowed opacity-50 hidden"
                }`}
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </motion.div>
      <div className="text-center mt-3">
        <span className="text-xs text-muted-foreground">CereBro can make mistakes. Consider verifying important information.</span>
      </div>
    </div>
  );
}

function ActionIconButton({
  icon,
  tooltip,
  onClick,
  disabled
}: {
  icon: React.ReactNode;
  tooltip: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "p-2 rounded-full transition-colors",
        disabled ? "text-muted-foreground/30 cursor-not-allowed" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      )}
      aria-label={tooltip}
      title={tooltip}
    >
      {icon}
    </button>
  );
}
