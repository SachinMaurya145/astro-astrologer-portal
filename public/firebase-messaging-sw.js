importScripts('https://www.gstatic.com/firebasejs/11.1.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.1.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBpnxRQ2C7Ha5NLKPWDTs5A9CoyBeXJB8c",
  authDomain: "astro-project-5aa76.firebaseapp.com",
  databaseURL: "https://astro-project-5aa76-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "astro-project-5aa76",
  storageBucket: "astro-project-5aa76.firebasestorage.app",
  messagingSenderId: "54505927131",
  appId: "1:54505927131:web:c83726c34b161bc7e337fe"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Manual showNotification removed to prevent double notifications.
});
