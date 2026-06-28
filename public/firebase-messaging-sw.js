importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCFlabOpLm4B3UQrSORgZ41nAD_ZK1x1GE",
  authDomain: "valora-83151.firebaseapp.com",
  projectId: "valora-83151",
  storageBucket: "valora-83151.firebasestorage.app",
  messagingSenderId: "712465220638",
  appId: "1:712465220638:web:d732b6de30c4198afcda0f"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(payload => {
  const title = payload.data?.title ?? 'Valora ✨';
  const body = payload.data?.body ?? 'New message';
  
  self.registration.showNotification(title, {
    body,
    icon: '/logo.png',
    badge: '/logo.png',
    vibrate: [200, 100, 200],
  });
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});
