'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { expertService } from '@/services/expertService';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  User, 
  Star, 
  ChevronLeft, 
  Save, 
  MessageCircle, 
  Phone, 
  Video, 
  Award,
  Globe,
  Loader2
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    experienceYears: 0,
    specialties: [] as string[],
    languages: [] as string[],
    rates: {
      chat: 0,
      voice: 0,
      video: 0
    }
  });

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    setFormData({
      name: user.name || '',
      bio: user.bio || '',
      experienceYears: user.experienceYears || 0,
      specialties: user.specialties || [],
      languages: user.languages || [],
      rates: {
        chat: user.rates?.chat || 0,
        voice: user.rates?.voice || 0,
        video: user.rates?.video || 0
      }
    });
  }, [user]);

  const handleSave = async () => {
    if (!user?._id) return;
    setLoading(true);
    try {
      const response = await expertService.updateProfile(user._id, formData);
      const updatedExpert = response.data || response; // Handle different response formats
      updateUser(updatedExpert);
      alert('Profile updated successfully in database');
    } catch (error) {
      console.error('Update error:', error);
      alert('Failed to update profile in database');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbff] font-['Outfit']">
      {/* Header */}
      <nav className="bg-white border-b border-slate-100 px-6 md:px-10 py-5 sticky top-0 z-50 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:text-indigo-600 transition-all">
            <ChevronLeft size={24} />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-900 leading-tight">My Professional Profile</h1>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Manage your public presence</p>
          </div>
        </div>
        <button 
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-3 px-8 py-3 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:scale-105 transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
          SAVE CHANGES
        </button>
      </nav>

      <main className="max-w-5xl mx-auto p-6 md:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
           {/* Left Column - Basic Info */}
           <div className="space-y-8">
              <div className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl shadow-slate-100/50 text-center">
                 <div className="relative inline-block mb-6">
                    <img 
                      src={`https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff&size=256`} 
                      className="w-32 h-32 rounded-[40px] border-4 border-indigo-50 shadow-lg shadow-indigo-100" 
                      alt="" 
                    />
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-lg border border-slate-50">
                       <Award size={20} />
                    </div>
                 </div>
                 <h2 className="text-2xl font-black text-slate-900 mb-1">{user?.name}</h2>
                 <p className="text-indigo-500 font-bold text-sm uppercase tracking-widest">{user?.specialties?.join(' • ')}</p>
                 
                 <div className="mt-8 flex items-center justify-center gap-2 px-6 py-3 bg-slate-50 rounded-2xl text-slate-500 font-bold text-sm">
                    <Globe size={16} />
                    {user?.languages?.join(', ')}
                 </div>
              </div>

              <div className="bg-slate-900 rounded-[40px] p-10 text-white shadow-2xl shadow-slate-200 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl"></div>
                 <h3 className="text-lg font-black mb-6 flex items-center gap-3">
                    <Star size={20} className="text-amber-400" />
                    Performance
                 </h3>
                 <div className="space-y-6">
                    <div className="flex justify-between items-center">
                       <span className="text-slate-400 font-bold text-sm">Total Consultations</span>
                       <span className="font-black text-xl">{user?.totalConsultations}</span>
                    </div>
                    <div className="flex justify-between items-center">
                       <span className="text-slate-400 font-bold text-sm">Average Rating</span>
                       <span className="font-black text-xl flex items-center gap-2">
                          {user?.rating} <Star size={14} fill="#fbbf24" className="text-amber-400" />
                       </span>
                    </div>
                 </div>
              </div>
           </div>

           {/* Right Column - Form */}
           <div className="lg:col-span-2 space-y-8">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl shadow-slate-100/50"
              >
                 <h3 className="text-xl font-black text-slate-900 mb-8 pb-4 border-b border-slate-50">About Information</h3>
                 
                 <div className="space-y-8">
                    <div>
                       <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Expert Biography</label>
                       <textarea 
                         rows={6}
                         className="w-full bg-slate-50 border-none rounded-[28px] p-6 text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-100 transition-all font-medium text-base leading-relaxed"
                         value={formData.bio}
                         onChange={(e) => setFormData({...formData, bio: e.target.value})}
                         placeholder="Describe your professional journey and expertise..."
                       />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div>
                          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Full Name</label>
                          <input 
                            type="text"
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-indigo-100 transition-all font-black text-lg"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                          />
                       </div>
                       <div>
                          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Years of Experience</label>
                          <input 
                            type="number"
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-indigo-100 transition-all font-black text-lg"
                            value={formData.experienceYears}
                            onChange={(e) => setFormData({...formData, experienceYears: Number(e.target.value)})}
                          />
                       </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div>
                          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Specialties (comma separated)</label>
                          <input 
                            type="text"
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-indigo-100 transition-all font-bold"
                            value={formData.specialties.join(', ')}
                            onChange={(e) => setFormData({...formData, specialties: e.target.value.split(',').map(s => s.trim())})}
                          />
                       </div>
                       <div>
                          <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">Languages (comma separated)</label>
                          <input 
                            type="text"
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-700 focus:ring-2 focus:ring-indigo-100 transition-all font-bold"
                            value={formData.languages.join(', ')}
                            onChange={(e) => setFormData({...formData, languages: e.target.value.split(',').map(s => s.trim())})}
                          />
                       </div>
                    </div>
                 </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl shadow-slate-100/50"
              >
                 <h3 className="text-xl font-black text-slate-900 mb-8 pb-4 border-b border-slate-50">Consultation Rates (per min)</h3>
                 
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 bg-slate-50 rounded-[32px] border border-transparent hover:border-indigo-100 transition-all group">
                       <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                          <MessageCircle size={24} />
                       </div>
                       <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Chat Rate</label>
                       <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-black text-xl">₹</span>
                          <input 
                            type="number"
                            className="w-full bg-transparent border-none p-0 text-slate-900 font-black text-2xl focus:ring-0"
                            value={formData.rates.chat}
                            onChange={(e) => setFormData({...formData, rates: {...formData.rates, chat: Number(e.target.value)}})}
                          />
                       </div>
                    </div>

                    <div className="p-6 bg-slate-50 rounded-[32px] border border-transparent hover:border-amber-100 transition-all group">
                       <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                          <Phone size={24} />
                       </div>
                       <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Voice Rate</label>
                       <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-black text-xl">₹</span>
                          <input 
                            type="number"
                            className="w-full bg-transparent border-none p-0 text-slate-900 font-black text-2xl focus:ring-0"
                            value={formData.rates.voice}
                            onChange={(e) => setFormData({...formData, rates: {...formData.rates, voice: Number(e.target.value)}})}
                          />
                       </div>
                    </div>

                    <div className="p-6 bg-slate-50 rounded-[32px] border border-transparent hover:border-emerald-100 transition-all group">
                       <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                          <Video size={24} />
                       </div>
                       <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Video Rate</label>
                       <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-black text-xl">₹</span>
                          <input 
                            type="number"
                            className="w-full bg-transparent border-none p-0 text-slate-900 font-black text-2xl focus:ring-0"
                            value={formData.rates.video}
                            onChange={(e) => setFormData({...formData, rates: {...formData.rates, video: Number(e.target.value)}})}
                          />
                       </div>
                    </div>
                 </div>
              </motion.div>
           </div>
        </div>
      </main>
    </div>
  );
}
