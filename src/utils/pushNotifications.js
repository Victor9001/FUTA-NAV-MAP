import { arrayUnion, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { app } from '../firebase'

/**
 * Push notifications (Firebase Cloud Messaging).
 *
 * Flow:
 * 1. The user taps "Enable push notifications" in the notification bell.
 *    Permission is NEVER requested on page load — only after that tap.
 * 2. We register public/firebase-messaging-sw.js under the narrow scope
 *    /firebase-cloud-messaging-push-scope so it does not take over the
 *    root scope from the PWA service worker (vite-plugin-pwa).
 * 3. getToken() with the VAPID key from VITE_FCM_VAPID_KEY (see
 *    .env.example; get the key from Firebase console > Project settings >
 *    Cloud Messaging > Web Push certificates).
 * 4. The token is saved on the signed-in user's document
 *    (users/{uid}, field fcmTokens) so the Cloud Function in functions/
 *    can target it later. Tokens are per device/browser.
 *
 * Without a VAPID key, or before the user opts in, push is simply off
 * and in-app notifications (the bell) still work.
 */

const SW_PATH = '/firebase-messaging-sw.js'
const SW_SCOPE = '/firebase-cloud-messaging-push-scope'

export function pushSupported() {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  )
}

export function pushPermission() {
  if (!pushSupported()) return 'unsupported'
  return Notification.permission
}

async function getMessaging() {
  const { getMessaging, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) return null
  return getMessaging(app)
}

export async function enablePushNotifications(uid) {
  if (!uid) return { ok: false, message: 'Sign in first to enable push notifications.' }
  if (!pushSupported()) {
    return { ok: false, message: 'Push notifications are not supported in this browser.' }
  }
  const vapidKey = import.meta.env.VITE_FCM_VAPID_KEY
  if (!vapidKey) {
    return {
      ok: false,
      message: 'No VAPID key set. Add VITE_FCM_VAPID_KEY to the site env (see .env.example).',
    }
  }

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        permission === 'denied'
          ? 'Notifications are blocked for this site. Allow them in your browser settings, then try again.'
          : 'Notification permission was not granted.',
    }
  }

  try {
    const messaging = await getMessaging()
    if (!messaging) return { ok: false, message: 'Push notifications are not supported in this browser.' }
    const registration = await navigator.serviceWorker.register(SW_PATH, { scope: SW_SCOPE })
    const { getToken } = await import('firebase/messaging')
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration })
    if (!token) return { ok: false, message: 'Could not get a push token. Try again.' }
    await setDoc(
      doc(db, 'users', uid),
      { fcmTokens: arrayUnion(token), updatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true, message: 'Push notifications on. You will get notified about new events and posts.' }
  } catch (err) {
    console.error('Enable push failed:', err)
    return { ok: false, message: 'Could not turn on push notifications. Try again.' }
  }
}

/**
 * Foreground messages: when the site is open and a push arrives, FCM
 * calls this instead of showing a system notification. `onMessageCb`
 * receives the payload so the UI can show a toast / refresh the bell.
 * Safe to call on every load; it no-ops when push is not set up.
 */
export async function setupForegroundMessaging(onMessageCb) {
  try {
    if (!pushSupported() || Notification.permission !== 'granted') return () => {}
    const messaging = await getMessaging()
    if (!messaging) return () => {}
    const { onMessage } = await import('firebase/messaging')
    return onMessage(messaging, (payload) => {
      try {
        onMessageCb(payload)
      } catch (err) {
        console.error('Foreground push handler failed:', err)
      }
    })
  } catch (err) {
    console.error('Foreground messaging setup failed:', err)
    return () => {}
  }
}
