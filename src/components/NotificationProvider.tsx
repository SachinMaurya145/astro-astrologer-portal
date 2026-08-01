'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuthStore } from '@/store/authStore';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';

const NotificationContext = createContext<any>(null);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const { token, user } = useAuthStore();
  const { notification } = useNotifications(token);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (notification) {
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <NotificationContext.Provider value={{ notification }}>
      {children}

      {/* Premium Top-Right Toast */}
      <AnimatePresence>
        {showToast && notification && (
          <motion.div
            initial={{ opacity: 0, x: 100, y: 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 100, scale: 0.95 }}
            className="fixed top-6 right-6 z-[9999] max-w-sm w-full"
          >
            <div className="bg-white/95 backdrop-blur-md border border-indigo-100 shadow-[0_20px_50px_rgba(79,70,229,0.15)] rounded-[24px] p-5 flex items-start gap-4">
              <div className="w-12 h-12 bg-indigo-600 rounded-[18px] flex items-center justify-center text-white shadow-lg shadow-indigo-200 shrink-0">
                <MessageSquare size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-slate-900 text-base leading-tight truncate">
                  {notification.notification?.title || 'New Message'}
                </h3>
                <p className="text-slate-500 text-sm font-medium mt-1 line-clamp-2">
                  {notification.notification?.body}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => setShowToast(false)}
                    className="text-[10px] font-black text-indigo-600 uppercase tracking-widest px-3 py-1 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    View Chat
                  </button>
                </div>
              </div>
              <button
                onClick={() => setShowToast(false)}
                className="text-slate-300 hover:text-slate-500 transition-colors p-1"
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </NotificationContext.Provider>
  );
};

export const useNotificationContext = () => useContext(NotificationContext);
