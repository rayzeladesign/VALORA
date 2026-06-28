import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

if (!getApps().length) {
  initializeApp({
    credential: cert(JSON.parse(process.env.FCM_SERVICE_ACCOUNT)),
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  
  const { token, title, body } = req.body;
  if (!token) return res.status(400).json({ error: 'No token' });

  try {
    await getMessaging().send({
  token,
  data: { title, body },
  notification: {        // ← tambahkan ini
    title,
    body,
  },
  webpush: {
    headers: { Urgency: 'high' },
    notification: {      // ← dan ini
      title,
      body,
      icon: '/logo.png',
      badge: '/logo.png',
    },
    fcmOptions: { link: '/' },
  },
});
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
