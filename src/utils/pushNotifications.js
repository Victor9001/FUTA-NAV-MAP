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
 *
 * Why "Enable push" used to fail with only "Could not turn on push
 * notifications. Try again.": every failure inside enablePushNotifications
 * — service-worker registration, getToken, and the Firestore write that
 * saves the token — fell into one catch that hid the real error. The
 * VAPID key itself was verified present in the live build, and the
 * permission prompt had already been granted, so the failure was in one
 * of those three steps. Two of them are now handled separately:
 * - getToken failures report their Firebase error code, so a VAPID
 *   mismatch (messaging/token-subscribe-failed) is named, not hidden.
 * - Saving the token is best-effort: if getToken succeeded but the
 *   Firestore write to users/{uid} is rejected (the Firestore rules for
 *   that collection were never set), push still turns on in this browser
 *   and the page says plainly that the token was not saved, instead of
 *   reporting the whole thing as failed.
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

/**
 * Name the failure instead of hiding it behind one generic message.
 * Returns { message, detail } where detail carries the underlying
 * Firebase error code, so the user can report exactly what failed.
 */
function describePushError(err) {
  const code = (err && err.code) || ''
  if (code === 'messaging/token-subscribe-failed') {
    return {
      message: 'Firebase could not subscribe this device.',
      detail:
        'Error: messaging/token-subscribe-failed. The VAPID key may not match this Firebase project — check that VITE_FCM_VAPID_KEY in Vercel is the key from this project (Firebase console > Project settings > Cloud Messaging).',
    }
  }
  if (code === 'messaging/failed-serviceworker-registration') {
    return {
      message: 'The push service worker could not be registered.',
      detail: 'Error: messaging/failed-serviceworker-registration. Reload the page and try again.',
    }
  }
  return {
    message: 'Could not turn on push notifications. Try again.',
    detail: code ? `Error: ${code}.` : '',
  }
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

  // Step 1: messaging + service-worker registration, each with its own error.
  let messaging
  let registration
  try {
    messaging = await getMessaging()
    if (!messaging) return { ok: false, message: 'Push notifications are not supported in this browser.' }
    registration = await navigator.serviceWorker.register(SW_PATH, { scope: SW_SCOPE })
  } catch (err) {
    console.error('Enable push failed (service worker):', err)
    return { ok: false, ...describePushError(err) }
  }

  // Step 2: get the push token.
  let token
  try {
    const { getToken } = await import('firebase/messaging')
    token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration })
  } catch (err) {
    console.error('Enable push failed (getToken):', err)
    return { ok: false, ...describePushError(err) }
  }
  if (!token) return { ok: false, message: 'Could not get a push token. Try again.' }

  // Step 3: save the token so the Cloud Function can target this device.
  // Best-effort: a rejected write (for example Firestore rules that do
  // not let a signed-in user write their own users/{uid} document) must
  // not report push itself as failed — the browser subscription works,
  // only the server-side targeting is missing.
  try {
    await setDoc(
      doc(db, 'users', uid),
      { fcmTokens: arrayUnion(token), updatedAt: serverTimestamp() },
      { merge: true }
    )
  } catch (err) {
    console.error('Enable push: token save failed:', err)
    return {
      ok: true,
      message: 'Push notifications on for this browser.',
      warning:
        'Your device token could not be saved, so pushes sent from the server cannot reach this device yet. ' +
        'This is usually Firestore rules: allow each signed-in user to write their own users/{uid} document. ' +
        'In-app notifications still work.',
    }
  }
  return { ok: true, message: 'Push notifications on. You will get notified about new events and posts.' }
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
