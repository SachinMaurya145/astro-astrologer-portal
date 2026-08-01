import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBpnxRQ2C7Ha5NLKPWDTs5A9CoyBeXJB8c",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "astro-project-5aa76.firebaseapp.com",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://astro-project-5aa76-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "astro-project-5aa76",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "astro-project-5aa76.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "54505927131",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:54505927131:web:c83726c34b161bc7e337fe",
  vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "BKC8GfxV_0MiGfAwIg8SQUPc0CU0D9rU3W5AcjERHDveRWIhthaH2pzkRrd58W8ZDEfLgOtCLLnn2qibmrH_RR4"
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

export { app, db, auth };

// FCM Helpers
export const requestForToken = async () => {
  if (typeof window === 'undefined') return null;
  
  console.log('--- FCM Token Retrieval Started ---');
  
  // Log config status (without secrets)
  console.log('Firebase Config Check:', {
    hasApiKey: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    hasProjectId: !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    hasVapidKey: !!process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  });

  try {
    const messaging = getMessaging(app);
    
    console.log('Registering Service Worker...');
    // Explicitly register service worker for better reliability in Next.js
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    console.log('Service Worker registered successfully:', registration.scope);

    console.log('Requesting token from Firebase...');
    const currentToken = await getToken(messaging, {
      vapidKey: firebaseConfig.vapidKey,
      serviceWorkerRegistration: registration,
    });
    
    return currentToken || null;
  } catch (err: any) {
    console.error('An error occurred while retrieving token:', err);
    if (err.code === 'messaging/token-subscribe-failed') {
      console.error('FCM Subscription failed. Possible causes: VAPID key mismatch, Cloud Messaging API disabled, or browser privacy settings.');
    }
    return null;
  }
};

export const onMessageListener = (callback: (payload: any) => void) => {
  if (typeof window === 'undefined') return () => {};
  const messaging = getMessaging(app);
  return onMessage(messaging, (payload) => {
    callback(payload);
  });
};

