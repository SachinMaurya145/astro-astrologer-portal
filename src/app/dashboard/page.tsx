'use client';

import React, { useState, useEffect } from 'react';
import { expertService } from '@/services/expertService';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  MessageSquare, 
  Power, 
  Clock, 
  History, 
  User, 
  TrendingUp, 
  DollarSign, 
  Star,
  Bell,
  RotateCcw,
  AlertCircle,
  X,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { IncomingCallModal } from '@/components/dashboard/IncomingCallModal';
import { toast } from 'react-hot-toast';

export default function ExpertDashboard() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();
  const { socket, isConnected } = useSocket();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [incomingSession, setIncomingSession] = useState<any>(null);
  const [showSwitchModal, setShowSwitchModal] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [user?._id]);

  useEffect(() => {
    if (!socket) return;

    // Register expert identity
    if (user?._id) {
      socket.emit('register', { userId: user._id, role: 'ASTROLOGER' });
    }

    const handleNewConsultation = (data: any) => {
      // Alert the expert
      if (typeof window !== 'undefined') {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => {});
      }
      setIncomingSession(data);
    };

    socket.on('new_consultation', handleNewConsultation);
    socket.on('check_queue', (data: any) => {
       console.log('Queue update:', data);
       fetchData();
    });
    socket.on('status_change', (data: any) => {
       if (data.astrologerId === user?._id) {
         updateUser({ status: data.status });
       }
    });

    socket.on('session_terminated', (data: { sessionId: string }) => {
       console.log('Session terminated:', data.sessionId);
       fetchData();
    });

    return () => {
      socket.off('new_consultation', handleNewConsultation);
      socket.off('status_change');
    };
  }, [socket, user?._id]);

  const fetchData = async () => {
    try {
      const [sessionsRes, profileRes] = await Promise.all([
        expertService.getSessions(user?._id),
        expertService.getProfile(user?._id)
      ]);
      
      setSessions(sessionsRes.data || []);
      if (profileRes.data) {
        updateUser(profileRes.data);
      }
    } catch (error) {
      console.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async () => {
    const newStatus = user?.status === 'ONLINE' ? 'OFFLINE' : 'ONLINE';
    try {
      await expertService.updateStatus(user?._id, newStatus);
      updateUser({ status: newStatus });
      toast.success(`You are now ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleAccept = async (id: string) => {
    // Check if we already have an active session locally to show the Switch Modal
    const hasActive = sessions.some(s => s.status === 'ACTIVE');
    if (hasActive) {
      setShowSwitchModal(id);
      setIncomingSession(null);
      return;
    }

    try {
      await expertService.acceptConsultation(id);
      router.push(`/chat/${id}`);
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Failed to accept';
      toast.error(msg);
      setIncomingSession(null);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await expertService.rejectConsultation(id);
      setIncomingSession(null);
      fetchData();
      toast.success('Request rejected');
    } catch (error) {
      toast.error('Failed to reject');
      setIncomingSession(null);
    }
  };

  const handleReset = async () => {
    if (!confirm('RESET ALL? This is for development cleanup.')) return;
    try {
      await expertService.resetAll();
      await fetchData();
      toast.success('System reset complete');
    } catch (error) {
      toast.error('Reset failed');
    }
  };

  const activeSessions = sessions.filter(s => s.status === 'ACTIVE');
  const waitingSessions = sessions.filter(s => s.status === 'REQUESTED');
  const completedSessions = sessions.filter(s => s.status === 'COMPLETED');
  
  // Calculate total lifetime revenue (gross)
  const totalLifetimeRevenue = completedSessions.reduce((acc, s) => acc + (s.totalCost || 0), 0);

  return (
    <div className="min-h-screen bg-[#fafbff] font-['Outfit'] relative">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-slate-100 px-6 md:px-10 py-4 sticky top-0 z-50 flex items-center justify-between">
        <div className="flex items-center gap-4 md:gap-8">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
              <Star size={20} fill="currentColor" />
            </div>
            <span className="font-black text-xl tracking-tighter text-slate-900">ASTRO<span className="text-indigo-600">EXPERT</span></span>
          </div>
          <div className="hidden lg:flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-100">
            <Link href="/dashboard" className="px-6 py-2 bg-white text-indigo-600 font-black rounded-xl shadow-sm">Dashboard</Link>
            <button className="px-6 py-2 text-slate-400 font-bold hover:text-slate-600 transition-all">Analytics</button>
            <Link href="/profile" className="px-6 py-2 text-slate-400 font-bold hover:text-slate-600 transition-all">My Profile</Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={async () => {
              if (user?._id) {
                try {
                  await expertService.updateStatus(user._id, 'OFFLINE');
                } catch (e) {
                  console.error('Failed to set offline on logout');
                }
              }
              useAuthStore.getState().logout();
              router.push('/login');
            }}
            className="p-3 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-100 transition-all group"
            title="Logout"
          >
            <Power size={20} />
          </button>
          <button 
            onClick={handleReset}
            className="p-3 bg-amber-50 text-amber-600 rounded-2xl hover:bg-amber-100 transition-all group"
            title="Reset System (Dev Only)"
          >
            <RotateCcw size={20} />
          </button>
          <button className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:text-indigo-600 transition-all relative">
            <Bell size={20} />
            <div className="absolute top-3 right-3 w-2 h-2 bg-rose-500 border-2 border-white rounded-full"></div>
          </button>
          <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
             <div className="text-right hidden sm:block">
               <div className="font-black text-sm text-slate-900">{user?.name || 'Guest Expert'}</div>
               <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user?.status || 'OFFLINE'}</div>
             </div>
             <img src={`https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff`} className="w-10 h-10 rounded-2xl border-2 border-indigo-50" alt="" />
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 md:p-10 space-y-10">
        {/* Hero Card */}
        <div className="flex flex-col lg:flex-row gap-8 items-stretch">
          <div className="flex-[3] bg-white rounded-[48px] p-8 md:p-12 border border-slate-100 shadow-2xl shadow-slate-200/20 relative overflow-hidden min-h-[400px] flex flex-col justify-center">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-50 rounded-full blur-3xl opacity-40 -mr-20 -mt-20"></div>
            <div className="relative z-10">
              <h1 className="text-4xl md:text-6xl font-black text-slate-900 mb-6 tracking-tight leading-[1.1]">
                Maximize your celestial <br className="hidden lg:block" /> impact today.
              </h1>
              <p className="text-slate-500 font-medium mb-10 max-w-2xl text-lg md:text-xl">
                You have <span className="text-indigo-600 font-black">{activeSessions.length} active sessions</span> and <span className="text-rose-500 font-black">{waitingSessions.length} users in waitlist</span>.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <button 
                  onClick={toggleStatus}
                  className={`w-full sm:w-auto flex items-center justify-center gap-3 px-12 py-6 rounded-[28px] text-lg font-black transition-all shadow-2xl hover:scale-105 active:scale-95 ${
                    user?.status === 'ONLINE' 
                      ? 'bg-emerald-500 text-white shadow-emerald-200' 
                      : 'bg-slate-900 text-white shadow-slate-300'
                  }`}
                >
                  <Power size={22} />
                  {user?.status === 'ONLINE' ? 'LIVE & RECEIVING' : 'GO ONLINE NOW'}
                </button>

                <div className="flex items-center gap-6">
                  <div className="bg-slate-50 px-8 py-5 rounded-[32px] border border-slate-100 flex items-center gap-4">
                    <div className="w-12 h-12 bg-white text-indigo-600 rounded-2xl flex items-center justify-center shadow-sm">
                      <TrendingUp size={20} />
                    </div>
                    <div>
                      <div className="text-xl font-black text-slate-900">₹{totalLifetimeRevenue.toLocaleString()}</div>
                      <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Gross Revenue</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Wallet Card */}
          <div className="flex-1 bg-indigo-600 rounded-[48px] p-10 text-white shadow-2xl shadow-indigo-200 flex flex-col justify-between relative overflow-hidden group min-h-[400px]">
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-all duration-700"></div>
            <div className="relative z-10">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-12">
                <DollarSign size={28} />
              </div>
              <h3 className="text-base font-bold opacity-70 mb-2 uppercase tracking-widest">Payout Balance</h3>
              <div className="text-5xl font-black mb-1 tracking-tighter">₹{(user?.walletBalance || 0).toLocaleString()}</div>
            </div>
            <button className="w-full bg-white text-indigo-600 font-black py-5 rounded-[28px] relative z-10 hover:bg-slate-50 transition-all mt-8 shadow-xl">
              WITHDRAW
            </button>
          </div>
        </div>

        {/* Live Consultations */}
        <div className="bg-white rounded-[48px] p-10 md:p-14 border border-slate-100 shadow-2xl shadow-slate-200/20">
          <h2 className="text-3xl font-black text-slate-900 flex items-center gap-4 mb-12">
            <div className="w-3 h-3 bg-rose-500 rounded-full animate-pulse"></div>
            Live Consultations
          </h2>
          <div className="space-y-6">
            {activeSessions.length > 0 ? activeSessions.map(session => (
              <motion.div key={session._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col lg:flex-row lg:items-center justify-between p-8 bg-white rounded-[44px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all">
                <div className="flex items-center gap-8">
                  <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 font-black text-2xl">
                    {session.userId?.firstName?.[0] || 'U'}
                  </div>
                  <div>
                    <div className="font-black text-xl text-slate-900">{session.userId?.firstName} {session.userId?.lastName}</div>
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest px-2 py-1 bg-indigo-50 rounded-md">{session.type} LIVE</span>
                  </div>
                </div>
                <Link href={`/chat/${session._id}`} className="mt-6 lg:mt-0 px-10 py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl hover:scale-105 transition-all flex items-center gap-3">
                  <MessageSquare size={20} /> RESUME
                </Link>
              </motion.div>
            )) : (
              <div className="text-center py-20 bg-slate-50 rounded-[48px] border-2 border-dashed border-slate-200 text-slate-400 font-black">No active sessions</div>
            )}
          </div>
        </div>

        {/* Past Sessions */}
        <div className="bg-white rounded-[48px] p-10 md:p-14 border border-slate-100 shadow-2xl shadow-slate-200/20">
          <h2 className="text-3xl font-black text-slate-900 mb-12">Past Sessions</h2>
          <div className="space-y-4">
            {completedSessions.length > 0 ? completedSessions.slice(0, 10).map((session) => (
              <div key={session._id} className="p-6 bg-slate-50 rounded-[32px] flex items-center justify-between border border-transparent hover:border-indigo-100 transition-all">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-indigo-600 font-black">
                    {session.userId?.firstName?.[0] || 'U'}
                  </div>
                  <div>
                    <div className="font-black text-slate-900">{session.userId?.firstName} {session.userId?.lastName}</div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">{new Date(session.createdAt).toLocaleDateString()} • {session.durationMinutes} mins</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-black text-slate-900">₹{session.totalCost}</div>
                  <Link href={`/chat/${session._id}`} className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Transcript</Link>
                </div>
              </div>
            )) : (
              <div className="text-center py-16 text-slate-400 font-black">No past sessions found</div>
            )}
          </div>
        </div>
      </main>

      <IncomingCallModal session={incomingSession} onAccept={handleAccept} onReject={handleReject} />
      {/* Switch User Modal code continues... */}

      <AnimatePresence>
        {showSwitchModal && (
          <div className="fixed inset-0 z-[500] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[48px] p-12 max-w-md w-full text-center shadow-2xl">
              <div className="w-24 h-24 bg-amber-50 text-amber-500 rounded-[32px] flex items-center justify-center mx-auto mb-8 shadow-inner">
                <AlertCircle size={48} />
              </div>
              <h2 className="text-3xl font-black text-slate-900 mb-4">Switch User?</h2>
              <p className="text-slate-500 font-bold mb-10 leading-relaxed">
                You already have an active session. Accepting this will <span className="text-rose-500 underline">END</span> the current one.
              </p>
              <div className="grid gap-4">
                <button
                  onClick={async () => {
                    const active = sessions.find(s => s.status === 'ACTIVE');
                    if (active) await expertService.endConsultation(active._id);
                    await expertService.acceptConsultation(showSwitchModal);
                    router.push(`/chat/${showSwitchModal}`);
                    setShowSwitchModal(null);
                    toast.success('Switched to new session!');
                  }}
                  className="w-full py-6 bg-indigo-600 text-white font-black rounded-[32px] shadow-2xl hover:bg-indigo-700 transition-all text-lg"
                >
                  YES, SWITCH NOW
                </button>
                <button onClick={() => setShowSwitchModal(null)} className="w-full py-6 bg-slate-100 text-slate-400 font-black rounded-[32px] hover:bg-slate-200 transition-all text-lg">
                  CANCEL
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
