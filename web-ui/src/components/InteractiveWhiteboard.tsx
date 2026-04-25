'use client';

import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface DrawAction {
  type: 'draw_path' | 'add_text' | 'clear' | 'highlight';
  x?: number;
  y?: number;
  text?: string;
  color?: string;
  path?: { x: number; y: number }[];
  agent?: 'Professor' | 'Peer';
}

interface InteractiveWhiteboardProps {
  actions: DrawAction[];
  isActive: boolean;
  onClose: () => void;
}

export default function InteractiveWhiteboard({ actions, isActive, onClose }: InteractiveWhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentSpeaker, setCurrentSpeaker] = useState<'Professor' | 'Peer' | null>(null);
  
  // Simulated Playback Engine
  useEffect(() => {
    if (!canvasRef.current || !isActive) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Playback loop (animating actions step-by-step)
    let timeoutIds: NodeJS.Timeout[] = [];
    
    actions.forEach((action, index) => {
      const delay = index * 1500; // 1.5 seconds between actions for playback effect
      
      const timeout = setTimeout(() => {
        if (action.agent) setCurrentSpeaker(action.agent);

        if (action.type === 'clear') {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        } else if (action.type === 'draw_path' && action.path && action.path.length > 0) {
          ctx.beginPath();
          ctx.moveTo(action.path[0].x, action.path[0].y);
          ctx.strokeStyle = action.color || '#e2e8f0';
          ctx.lineWidth = 4;
          
          // Animate the path drawing
          let step = 1;
          const drawStep = () => {
            if (step < action.path!.length) {
              ctx.lineTo(action.path![step].x, action.path![step].y);
              ctx.stroke();
              step++;
              requestAnimationFrame(drawStep);
            }
          };
          requestAnimationFrame(drawStep);
          
        } else if (action.type === 'add_text' && action.x && action.y && action.text) {
          ctx.font = '24px Inter, sans-serif';
          ctx.fillStyle = action.color || '#f8fafc';
          ctx.fillText(action.text, action.x, action.y);
        } else if (action.type === 'highlight' && action.x && action.y) {
          ctx.beginPath();
          ctx.arc(action.x, action.y, 30, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(234, 179, 8, 0.3)'; // yellow glow
          ctx.fill();
        }
      }, delay);
      
      timeoutIds.push(timeout);
    });

    return () => {
      timeoutIds.forEach(clearTimeout);
    };
  }, [actions, isActive]);

  if (!isActive) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-8"
      >
        <div className="relative w-full max-w-5xl aspect-video bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          
          {/* Top Bar */}
          <div className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-6">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="ml-4 text-slate-300 font-medium tracking-wide text-sm">CereBro Live Classroom</span>
            </div>
            <button 
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
            >
              ✕ Close
            </button>
          </div>

          {/* Canvas Area */}
          <div className="relative flex-1 bg-slate-950">
            <canvas 
              ref={canvasRef}
              width={1024}
              height={576}
              className="w-full h-full object-contain"
            />
            
            {/* Speaker Indicator */}
            <AnimatePresence>
              {currentSpeaker && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute bottom-6 left-6 px-4 py-2 rounded-full bg-slate-800/90 border border-slate-700 shadow-lg flex items-center gap-3 backdrop-blur-md"
                >
                  <div className={`w-2 h-2 rounded-full animate-pulse ${currentSpeaker === 'Professor' ? 'bg-blue-400' : 'bg-purple-400'}`} />
                  <span className="text-slate-200 text-sm font-medium">
                    {currentSpeaker} is explaining...
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
