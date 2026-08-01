'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Video, MessageSquare, X, Check } from 'lucide-react';

interface IncomingCallModalProps {
  session: {
    sessionId: string;
    type: 'CHAT' | 'VOICE' | 'VIDEO';
    user: {
      _id: string;
      name: string;
    };
  } | null;
  onAccept: (sessionId: string) => void;
  onReject: (sessionId: string) => void;
}

export function IncomingCallModal({ session, onAccept, onReject }: IncomingCallModalProps) {
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    if (!session) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          onReject(session.sessionId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session]);

  if (!session) return null;

  const Icon = session.type === 'VIDEO' ? Video : session.type === 'VOICE' ? Phone : MessageSquare;
  const colorClass = session.type === 'VIDEO' ? 'bg-purple-600' : session.type === 'VOICE' ? 'bg-emerald-600' : 'bg-indigo-600';

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md"
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden relative"
        >
          {/* Progress Bar */}
          <div className="absolute top-0 left-0 h-1 bg-slate-100 w-full">
            <motion.div 
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 30, ease: 'linear' }}
              className={`h-full ${colorClass}`}
            />
          </div>

          <div className="p-10 text-center">
            <div className={`w-20 h-20 ${colorClass} text-white rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-100 animate-bounce`}>
              <Icon size={40} />
            </div>

            <h2 className="text-3xl font-black text-slate-900 mb-2">Incoming {session.type}</h2>
            <p className="text-slate-500 font-bold mb-8">
              <span className="text-indigo-600">{session.user.name}</span> is waiting for your guidance.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => onReject(session.sessionId)}
                className="flex items-center justify-center gap-3 py-5 bg-slate-100 text-slate-600 font-black rounded-3xl hover:bg-rose-50 hover:text-rose-600 transition-all group"
              >
                <X size={20} className="group-hover:rotate-90 transition-transform" />
                REJECT
              </button>
              <button 
                onClick={() => onAccept(session.sessionId)}
                className={`flex items-center justify-center gap-3 py-5 ${colorClass} text-white font-black rounded-3xl shadow-xl hover:scale-105 active:scale-95 transition-all`}
              >
                <Check size={20} />
                ACCEPT
              </button>
            </div>

            <div className="mt-8 text-xs font-bold text-slate-400 uppercase tracking-widest">
              Auto-rejecting in {timeLeft} seconds
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
