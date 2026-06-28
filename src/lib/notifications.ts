import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const VAPID_KEY = import.meta.env.VITE_VAPID_KEY;

export async function initNotifications(userName: string) {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    await navigator.serviceWorker.ready;

    const messaging = getMessaging();
    const token = await getToken(messaging, { 
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    
    if (token) {
      await setDoc(doc(db, 'fcm_tokens', userName), { token, userName });
    }

    // Handle foreground messages
    onMessage(messaging, payload => {
      const title = payload.data?.title ?? 'Valora ✨';
      const body = payload.data?.body ?? 'New message';
      new Notification(title, { body, icon: '/logo.png' });
    });

  } catch (err) {
    console.error('Notification error:', err);
  }
}

export async function sendNotification(senderName: string, message: string, recipientName: string) {
  try {
    const { getDoc, doc: firestoreDoc } = await import('firebase/firestore');
    const tokenDoc = await getDoc(firestoreDoc(db, 'fcm_tokens', recipientName));
    if (!tokenDoc.exists()) return;
    
    const { token } = tokenDoc.data();
    await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        title: 'Valora ✨',
        body: `${senderName}: ${message}`,
      }),
    });
  } catch (err) {
    console.error('Send notification error:', err);
  }
}
