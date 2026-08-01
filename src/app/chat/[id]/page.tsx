'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { expertService } from '@/services/expertService';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Clock, X, MessageSquare, AlertCircle, Wifi, WifiOff, Phone, Check } from 'lucide-react';
import { useAgora } from '@/hooks/useAgora';
import { VideoCallOverlay } from '@/components/chat/VideoCallOverlay';
import { IncomingCallModal } from '@/components/dashboard/IncomingCallModal';
import { toast } from 'react-hot-toast';

import { db } from '@/config/firebase';
import { ref, onValue, push, set, limitToLast, query } from 'firebase/database';

interface Message {
  _id?: string;
  sessionId: string;
  senderId: any;
  senderName?: string;
  text: string;
  timestamp: string | number;
  createdAt?: string;
  type?: string;
}

export default function ExpertChatPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;
  const { socket, isConnected } = useSocket();
  const { user } = useAuthStore();

  const [session, setSession] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [timer, setTimer] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCallOverlay, setShowCallOverlay] = useState(false);
  const [isOtherPartyTyping, setIsOtherPartyTyping] = useState(false);
  const [incomingSession, setIncomingSession] = useState<any>(null);
  const [showSwitchModal, setShowSwitchModal] = useState<string | null>(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [isOtherPartyOnline, setIsOtherPartyOnline] = useState(false);

  const {
    localVideoTrack,
    remoteUsers,
    joinState,
    isAudioMuted,
    isVideoMuted,
    toggleAudio,
    toggleVideo,
    join,
    leave
  } = useAgora();

  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchSessionData = async () => {
    try {
      const sessionRes = await expertService.getSessionById(sessionId);
      if (sessionRes.data.status === 'COMPLETED') {
        toast.error('This session has already ended.');
        router.push('/dashboard');
        return;
      }
      setSession(sessionRes.data);
      console.log('Expert Session Loaded:', sessionRes.data);

      const historyRes = await expertService.getChatHistory(sessionId);
      setMessages(historyRes.data || []);
    } catch (error) {
      console.error('Fetch failed');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId && user) {
      fetchSessionData();
    }
  }, [sessionId, user?._id, user?.id]);

  // Firebase Real-time Message Listener
  useEffect(() => {
    if (!sessionId || !db) return;

    const messagesRef = ref(db, `sessions/${sessionId}/messages`);
    const q = query(messagesRef, limitToLast(100));

    const unsubscribe = onValue(q, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const firebaseMessages = Object.keys(data).map(key => ({
          ...data[key],
          _id: key
        }));

        // Merge with MongoDB messages, avoiding duplicates
        setMessages(prev => {
          const combined = [...prev];
          firebaseMessages.forEach(fm => {
            const exists = combined.some(m =>
              (m._id === fm._id) ||
              (m.text === fm.text && Math.abs(Number(m.timestamp) - Number(fm.timestamp)) < 1000)
            );
            if (!exists) combined.push(fm);
          });
          return combined.sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
        });
      }
    });

    return () => unsubscribe();
  }, [sessionId]);

  useEffect(() => {
    if (session?.status === 'ACTIVE' && (session?.type === 'VOICE' || session?.type === 'VIDEO')) {
      if (session.agoraToken && session.agoraChannelName && !joinState) {
        join(session.agoraChannelName, session.agoraToken, session.type, 200);
        setShowCallOverlay(true);
      }
    }
  }, [session, joinState, join]);

  useEffect(() => {
    if (!socket || !sessionId || !user) return;

    // Join room for Presence and Signaling
    socket.emit('join_session', sessionId);

    // Socket is now only for session management, NOT for messages
    socket.on('session_update', (data: any) => {
      setTimer(data.durationMinutes * 60);
      setSession((prev: any) => ({ ...prev, totalCost: data.totalCost }));
    });

    socket.on('user_typing', (data: any) => {
      if (data.userId !== String(user?._id || user?.id)) {
        setIsOtherPartyTyping(data.isTyping);
      }
    });

    socket.on('session_terminated', (data: any) => {
      toast.success('Session Ended');
      router.push('/dashboard');
    });

    socket.on('presence_update', (data: { userId: string, role: string, status: 'ONLINE' | 'AWAY' }) => {
       if (data.role === 'USER') {
         setIsOtherPartyOnline(data.status === 'ONLINE');
       }
    });
    
    socket.on('request_presence', (data: { requesterId: string }) => {
      socket.emit('announce_presence', { 
        to: data.requesterId, 
        userId: String(user?._id || user?.id), 
        role: 'ASTROLOGER' 
      });
    });

    // If session already shows userJoined, set initial online status
    if (session?.userJoined) {
      setIsOtherPartyOnline(true);
    }

    const handleNewConsultation = (data: any) => {
      // Audio Alert Fallback (if mp3 is missing)
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
      } catch (e) {
        // Fallback to file if exists
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => {});
      }
      setIncomingSession(data);
    };

    socket.on('new_consultation', handleNewConsultation);

    return () => {
      socket.off('session_terminated');
      socket.off('new_consultation');
    };
  }, [socket, sessionId, user?._id, user?.id]);

  useEffect(() => {
    if (session?.status === 'ACTIVE') {
      const interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [session?.status]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const currentUserId = user?._id || user?.id;

    if (!inputText.trim() || !currentUserId) return;

    const timestamp = Date.now();
    const msgData = {
      sessionId: sessionId.toString(),
      senderId: String(currentUserId),
      senderName: user.name || 'Expert',
      text: inputText.trim(),
      timestamp: timestamp,
      type: 'TEXT'
    };

    // 1. Write to Firebase for Real-time delivery
    try {
      const messagesRef = ref(db, `sessions/${sessionId}/messages`);
      const newMessageRef = push(messagesRef);
      await set(newMessageRef, msgData);
    } catch (error) {
      console.error('Firebase send failed:', error);
    }

    // 2. Emit to Socket for MongoDB Archiving
    if (socket) {
      socket.emit('send_message', { ...msgData, timestamp: new Date(timestamp).toISOString() });
      socket.emit('typing', { sessionId, userId: String(currentUserId), isTyping: false });
    }

    setInputText('');
  };

  const typingTimeoutRef = useRef<any>(null);
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);

    if (!socket || !sessionId) return;

    // Emit typing start
    socket.emit('typing', { sessionId, userId: String(user?._id || user?.id), isTyping: true });

    // Clear previous timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    // Emit typing stop after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { sessionId, userId: String(user?._id || user?.id), isTyping: false });
    }, 2000);
  };

  const performEndSession = async () => {
    try {
      if (joinState) await leave();
      await expertService.endConsultation(sessionId);
      router.push('/dashboard');
    } catch (error) {
      console.error('Failed to end session');
      toast.error('Error ending session. Please try again.');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-indigo-600 animate-pulse">Initializing Expert Session...</div>;

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden font-['Outfit']">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-8 py-5 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-14 h-14 bg-slate-100 rounded-[20px] flex items-center justify-center text-slate-400 font-black text-2xl">
              {session?.userId?.firstName?.[0] || 'U'}
            </div>
            <div className={`absolute -bottom-1 -right-1 w-5 h-5 border-4 border-white rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-xl text-slate-900 leading-tight">{session?.userId?.firstName} {session?.userId?.lastName}</h1>
              {isConnected ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-rose-500" />}
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${isOtherPartyOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                {isOtherPartyOnline ? 'USER ONLINE' : 'USER AWAY'}
              </span>
              {session?.isFree && (
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-indigo-600 text-white animate-pulse">
                  FREE SESSION
                </span>
              )}
              <div className="flex items-center gap-1.5 text-slate-400 font-bold text-xs">
                <Clock size={14} className="text-indigo-400" />
                {formatTime(timer)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-3 px-6 py-3 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
            <div className="text-right">
              <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Est. Earnings</div>
              <div className="text-sm font-black text-indigo-600">
                {session?.isFree ? '₹0.00 (Trial)' : `₹${Math.max(session?.totalCost || 0, (timer / 60) * (session?.ratePerMinute || 0)).toFixed(2)}`}
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowEndConfirm(true)}
            className="px-8 py-3 bg-rose-600 text-white font-black rounded-2xl shadow-xl shadow-rose-100 hover:scale-105 transition-all"
          >
            END SESSION
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <span className="px-6 py-3 bg-white/80 backdrop-blur-md text-slate-400 rounded-full text-[11px] font-black uppercase tracking-[0.2em] border border-slate-100 shadow-sm">
              Session Initiated at {new Date(session?.startTime || '').toLocaleTimeString()}
            </span>
          </div>

          <div className="space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => {
                const msgSenderId = String(msg.senderId?._id || msg.senderId || '');
                const currentUserId = String(user?._id || user?.id || '');
                const isMine = msgSenderId === currentUserId;

                const rawSenderName = isMine ? 'You' : (msg.senderName || session?.userId?.firstName || 'Customer');
                const senderName = String(rawSenderName);

                return (
                  <motion.div
                    key={msg._id || idx}
                    initial={{ opacity: 0, y: 15, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} space-y-1`}
                  >
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                      {senderName}
                    </span>
                    <div className="flex items-end gap-3 max-w-[85%] md:max-w-[70%]">
                      {!isMine && (
                        <div className="w-8 h-8 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-400 font-black text-xs flex-shrink-0 mb-1">
                          {senderName[0] || '?'}
                        </div>
                      )}
                      <div className={`px-6 py-4 shadow-sm relative ${isMine
                        ? 'bg-indigo-600 text-white rounded-[32px] rounded-br-none shadow-indigo-100 shadow-xl'
                        : 'bg-white text-slate-700 rounded-[32px] rounded-bl-none border border-slate-100 shadow-sm'
                        }`}>
                        <p className="text-[16px] leading-relaxed font-medium">{msg.text}</p>
                        <div className={`flex items-center gap-2 mt-2 opacity-40 text-[9px] font-black uppercase tracking-widest ${isMine ? 'justify-end' : 'justify-start'}`}>
                          {new Date(msg.timestamp || msg.createdAt || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {isMine && <span className="ml-1 text-[12px] font-bold">✓✓</span>}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={chatEndRef} />
          </div>
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-slate-100 p-8 shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
        {!isConnected && (
          <div className="max-w-4xl mx-auto mb-4 p-2 bg-rose-50 text-rose-500 text-xs font-bold rounded-lg flex items-center justify-center gap-2 animate-bounce">
            <WifiOff size={14} /> Connection lost. Reconnecting...
          </div>
        )}
        <div className="max-w-4xl mx-auto flex gap-4 items-center">
          <div className="flex-1 relative group">
            <div className="absolute inset-0 bg-indigo-100 rounded-[28px] blur-xl opacity-0 group-focus-within:opacity-30 transition-all duration-500"></div>
            <input
              type="text"
              placeholder="Provide your professional guidance here..."
              className="w-full bg-slate-50 border-none rounded-[28px] py-5 px-8 text-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-100 transition-all relative z-10 shadow-inner text-base font-medium"
              value={inputText}
              onChange={handleInputChange}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            />
            {isOtherPartyTyping && (
              <div className="absolute -top-10 left-8 flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                </div>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{session?.userId?.firstName || 'User'} is typing...</span>
              </div>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || !isConnected}
            className={`w-16 h-16 rounded-[28px] flex items-center justify-center transition-all relative z-10 ${inputText.trim() && isConnected
              ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-200 active:scale-90 hover:rotate-3'
              : 'bg-slate-100 text-slate-300'
              }`}
          >
            <Send size={24} />
          </button>
        </div>
      </footer>
      {/* Video Call Overlay */}
      <AnimatePresence>
        {showCallOverlay && (
          <VideoCallOverlay
            type={session?.type}
            localVideoTrack={localVideoTrack}
            remoteUsers={remoteUsers}
            onLeave={() => setShowCallOverlay(false)}
            userName={session?.userId?.firstName || 'Customer'}
            isAudioMuted={isAudioMuted}
            isVideoMuted={isVideoMuted}
            onToggleAudio={toggleAudio}
            onToggleVideo={toggleVideo}
          />
        )}
      </AnimatePresence>

      {/* Re-open Call Button (if minimized) */}
      {!showCallOverlay && (session?.type === 'VIDEO' || session?.type === 'VOICE') && joinState && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setShowCallOverlay(true)}
          className="fixed bottom-32 right-8 w-16 h-16 bg-emerald-500 text-white rounded-full shadow-2xl flex items-center justify-center z-40 hover:bg-emerald-600 transition-all"
        >
          <Phone className="animate-pulse" />
        </motion.button>
      )}

      {/* Incoming Request Modal while in Chat */}
      <IncomingCallModal 
        session={incomingSession} 
        onAccept={(id) => {
           setShowSwitchModal(id);
           setIncomingSession(null);
        }} 
        onReject={(id) => {
           expertService.rejectConsultation(id).then(() => {
              toast.success('Request moved to waitlist');
              setIncomingSession(null);
           });
        }} 
      />

      {/* Premium Choice Modals */}
      <AnimatePresence>
        {/* 1. End Session Confirmation Modal */}
        {showEndConfirm && (
           <div className="fixed inset-0 z-[300] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[48px] p-12 max-w-sm w-full text-center shadow-[0_50px_100px_rgba(0,0,0,0.4)]">
                <div className="w-24 h-24 bg-rose-50 text-rose-600 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-inner">
                  <AlertCircle size={48} />
                </div>
                <h2 className="text-3xl font-black text-slate-900 mb-4">End Session?</h2>
                <p className="text-slate-500 font-bold mb-10 leading-relaxed">
                  Are you sure you want to end this consultation? This will stop billing for <span className="text-indigo-600">{session?.userId?.firstName}</span>.
                </p>
                <div className="space-y-4">
                  <button onClick={performEndSession} className="w-full py-5 bg-rose-600 text-white font-black rounded-3xl shadow-xl shadow-rose-100 hover:bg-rose-700 transition-all text-lg">YES, END NOW</button>
                  <button onClick={() => setShowEndConfirm(false)} className="w-full py-5 bg-slate-100 text-slate-400 font-black rounded-3xl hover:bg-slate-200 transition-all text-lg">CANCEL</button>
                </div>
              </motion.div>
           </div>
        )}

        {/* 2. Switch Session Choice Modal */}
        {showSwitchModal && (
          <div className="fixed inset-0 z-[400] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[48px] p-12 max-w-md w-full text-center shadow-[0_50px_100px_rgba(0,0,0,0.4)]">
              <div className="w-24 h-24 bg-amber-50 text-amber-500 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-inner">
                <Check size={48} />
              </div>
              <h2 className="text-3xl font-black text-slate-900 mb-4">New Request!</h2>
              <p className="text-slate-500 font-bold mb-10 leading-relaxed">
                You are currently in a session. What would you like to do with the incoming request?
              </p>
              
              <div className="grid grid-cols-1 gap-4">
                <button
                  onClick={async () => {
                    // 1. Terminate current
                    if (joinState) await leave();
                    await expertService.endConsultation(sessionId);
                    // 2. Accept new
                    await expertService.acceptConsultation(showSwitchModal);
                    // 3. Move to new
                    router.push(`/chat/${showSwitchModal}`);
                    setShowSwitchModal(null);
                    toast.success('Switched to new consultation!');
                  }}
                  className="w-full py-6 bg-indigo-600 text-white font-black rounded-[32px] shadow-2xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 text-lg"
                >
                  <MessageSquare size={24} />
                  SWITCH TO NEW
                </button>
                <button
                  onClick={() => {
                    setShowSwitchModal(null);
                    toast.success('User remains in your waitlist');
                  }}
                  className="w-full py-6 bg-slate-100 text-slate-500 font-black rounded-[32px] hover:bg-slate-200 transition-all flex items-center justify-center gap-3 text-lg"
                >
                  <Clock size={24} />
                  KEEP IN QUEUE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
