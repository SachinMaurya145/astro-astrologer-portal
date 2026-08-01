import { useEffect, useState } from 'react';
import { requestForToken, onMessageListener } from '@/config/firebase';
import axios from 'axios';

export const useNotifications = (token: string | null) => {
  const [notification, setNotification] = useState<any>(null);

  console.log('useNotifications Hook Initialized, Token present:', !!token);

  useEffect(() => {
    if (!token) return;

    const setupNotifications = async () => {
      try {
        // Request browser permission explicitly
        console.log('Requesting notification permission...');
        const permission = await Notification.requestPermission();
        console.log('Notification permission status:', permission);
        
        if (permission !== 'granted') {
          console.warn('Notification permission not granted:', permission);
          return;
        }

        const fcmToken = await requestForToken();
        if (fcmToken) {
          console.log('FCM Token retrieved successfully:', fcmToken);
          // Register token with backend
          try {
            const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
            // Avoid double /api if baseUrl already ends with it
            const apiPath = baseUrl.endsWith('/api') ? '/system/device/token' : '/api/system/device/token';
            
            const response = await axios.post(`${baseUrl}${apiPath}`, 
              { token: fcmToken },
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch (error: any) {
            console.error('Failed to register device token with backend:', error.response?.data || error.message);
          }
        } else {
          console.warn('Could not retrieve FCM token');
        }
      } catch (err) {
        console.error('Error during notification setup:', err);
      }
    };

    setupNotifications();
    
    // Listen for foreground messages
    const unsubscribe = onMessageListener((payload) => {
      setNotification(payload);
      console.log('Notification received in foreground:', payload);
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [token]);

  return { notification };
};
