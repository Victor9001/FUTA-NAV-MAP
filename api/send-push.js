/**
 * FUTA Nav push sender — Vercel serverless function.
 *
 * This is the LIVE push sender. It replaces the Firebase Cloud Functions
 * in functions/ (never deployed: deploying those needs a billing account
 * on the project, and this site has none yet).
 *
 * How it works:
 * 1. The admin approves an event / Discover post in the web app. The app
 *    writes the in-app notification document to Firestore, then calls
 *    this endpoint (see src/utils/notifications.js `notifyPublish`).
 * 2. This endpoint verifies the caller's Firebase ID token and checks
 *    the caller is the admin (ADMIN_UID env var — same value as the
 *    site's VITE_ADMIN_UID), so only the admin can trigger a push.
 * 3. It reads the notification document, collects every FCM token stored
 *    in users/{uid}.fcmTokens, and sends the push with the Admin SDK.
 * 4. It marks the document pushSent so a retry can never double-send,
 *    and removes tokens FCM says are no longer valid.
 *
 * Env vars (Vercel > Project Settings > Environment Variables, Production):
 * - FIREBASE_SERVICE_ACCOUNT: the whole service-account JSON for the
 *   futa-nav project (Firebase console > Project settings > Service
 *   accounts > Generate new private key). Secret — never commit it.
 * - ADMIN_UID: the admin's Firebase uid (same value as VITE_ADMIN_UID).
 *
 * No billing account is needed: Vercel's Hobby plan runs this function,
 * and FCM sending itself is free.
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'

function getAdmin() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set')
    initializeApp({ credential: cert(JSON.parse(raw)) })
  }
  return {
    auth: getAuth(),
    db: getFirestore(),
    messaging: getMessaging(),
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' })
  }

  let admin
  try {
    admin = getAdmin()
  } catch (err) {
    console.error('Admin SDK init failed:', err)
    return res.status(500).json({ error: 'Push sender is not configured' })
  }

  // Only the admin may trigger a push.
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Missing ID token' })
  let caller
  try {
    caller = await admin.auth.verifyIdToken(token)
  } catch {
    return res.status(401).json({ error: 'Invalid ID token' })
  }
  if (!process.env.ADMIN_UID || caller.uid !== process.env.ADMIN_UID) {
    return res.status(403).json({ error: 'Not the admin' })
  }

  const { notificationId } = req.body || {}
  if (!notificationId || typeof notificationId !== 'string') {
    return res.status(400).json({ error: 'notificationId is required' })
  }

  const ref = admin.db.collection('notifications').doc(notificationId)
  const snap = await ref.get()
  if (!snap.exists) return res.status(404).json({ error: 'Notification not found' })
  const n = snap.data()
  if (n.pushSent) return res.status(200).json({ ok: true, alreadySent: true })

  // Collect every stored FCM token (users/{uid}.fcmTokens).
  const usersSnap = await admin.db.collection('users').select('fcmTokens').get()
  const tokens = []
  const tokenOwner = new Map()
  usersSnap.forEach((d) => {
    const list = d.data().fcmTokens || []
    list.forEach((t) => {
      if (!tokenOwner.has(t)) {
        tokenOwner.set(t, d.id)
        tokens.push(t)
      }
    })
  })
  if (tokens.length === 0) {
    await ref.update({ pushSent: true, pushSentAt: FieldValue.serverTimestamp() })
    return res.status(200).json({ ok: true, sent: 0, note: 'No push tokens saved yet' })
  }

  const message = {
    notification: { title: n.title, body: n.body || '' },
    data: {
      link: n.link || '/events',
      type: n.type || '',
      refId: n.refId || '',
    },
    tokens,
  }
  const result = await admin.messaging.sendEachForMulticast(message)

  // Drop tokens FCM says are no longer valid.
  const dead = []
  result.responses.forEach((r, i) => {
    if (!r.success && r.error && r.error.code === 'messaging/registration-token-not-registered') {
      dead.push(tokens[i])
    }
  })
  for (const token of dead) {
    const uid = tokenOwner.get(token)
    if (uid) {
      await admin.db
        .collection('users')
        .doc(uid)
        .update({ fcmTokens: FieldValue.arrayRemove(token) })
        .catch(() => {})
    }
  }

  await ref.update({ pushSent: true, pushSentAt: FieldValue.serverTimestamp() })
  return res.status(200).json({
    ok: true,
    sent: result.successCount,
    failed: result.failureCount,
  })
}
