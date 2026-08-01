'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import apiClient from '@/services/apiClient';
import { motion } from 'framer-motion';
import { Star, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.post('/astrologers/login', { email, password });
      const { expert, token } = response.data.data;
      
      setAuth(expert, token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbff] flex items-center justify-center p-6 font-['Outfit']">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-[24px] flex items-center justify-center text-white mx-auto mb-6 shadow-2xl shadow-indigo-200">
            <Star size={32} fill="currentColor" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Expert Portal</h1>
          <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Guidance through the stars</p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-2xl shadow-slate-200/50"
        >
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                <input 
                  type="email" 
                  required
                  placeholder="your@email.com"
                  className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 text-slate-700 placeholder:text-slate-300 focus:ring-2 focus:ring-indigo-100 transition-all font-medium"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-rose-50 text-rose-500 text-xs font-bold p-4 rounded-xl border border-rose-100 flex items-center gap-2"
              >
                <Star size={14} className="fill-current" />
                {error}
              </motion.div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white font-black py-5 rounded-2xl shadow-2xl shadow-indigo-100 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  SIGN IN TO PORTAL
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
        </motion.div>

        <div className="text-center mt-8 space-y-4">
           <p className="text-slate-500 text-sm font-medium">
             Don't have an account?{' '}
             <Link href="/register" className="text-indigo-600 font-black hover:text-indigo-500 transition-colors">
               Create Account
             </Link>
           </p>
           <p className="text-slate-400 text-sm font-bold">
             Forgot your password? <span className="text-indigo-600 cursor-pointer">Contact Support</span>
           </p>
        </div>
      </div>
    </div>
  );
}
