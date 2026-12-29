import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { auth } from '../firebase'

/**
 * In-app notifications live in the `notifications` Firestore collection.
 *
 * Design (kept deliberately simple):
 * - One document per published item, with a deterministic id
 *   (`event_<eventId>` / `post_<postId>`), so the client-side write on
 *   approval and the Cloud Function trigger write the same document and
 *   can never create duplicates.
 * - Notifications are global (every visitor sees the same list), but read
 *   state is per user: `readBy` holds the uids of signed-in users who have
 *   read it. Signed-out visitors can read the list but their reads are
 *   not stored.
 * - A notification is created when an event or a Discover post is
 *   APPROVED (published), not when it is submitted for approval.
 *
 * Client writes to this collection need Firestore rules that let the admin
 * write `notifications` documents (and let everyone read them). The Cloud
 * Function in functions/ writes the same documents with the Admin SDK, so
 * it works even if the client write is blocked by rules.
 */

export function notificationId(type, refId) {
  return `${type}_${refId}`
}

export async function createNotification({ type, refId, title, body, link }) {
  const ref = doc(db, 'notifications', notificationId(type, refId))
  await setDoc(
    ref,
    {
      type,
      refId,
      title,
      body: body || '',
      link,
      readBy: [],
      createdAt: serverTimestamp(),
    },
    { merge: true }
  )
  return ref.id
}

/** Notification payload for a newly approved event. Link opens /e/:id. */
export function eventNotification(ev) {
  return {
    type: 'event',
    refId: ev.id,
    title: `New event: ${ev.title}`,
    body: ev.locationNote || '',
    link: `/e/${ev.id}`,
  }
}

/** Notification payload for a newly approved Discover post. Link opens /p/:id. */
export function postNotification(post) {
  return {
    type: 'post',
    refId: post.id,
    title: `New post: ${post.title}`,
    body: post.placeName ? `At ${post.placeName}` : '',
    link: `/p/${post.id}`,
  }
}

/**
 * Best-effort wrapper for the approval flows: creating the notification
 * must never break approving the event/post itself, so failures are
 * logged and swallowed here.
 *
 * After the in-app notification is written, it also asks the Vercel
 * push sender (api/send-push.js) to buzz everyone's phone. That endpoint
 * verifies the caller is the admin from their Firebase ID token, and it
 * marks the notification pushSent so a retry can never double-send.
 * The Cloud Functions in functions/ are NOT deployed (they need a
 * billing account), so this endpoint is the live push sender.
 */
export async function notifyPublish(payload) {
  let id = null
  try {
    id = await createNotification(payload)
  } catch (err) {
    console.error('Notification create failed (approval still went through):', err)
    return
  }
  try {
    const user = auth.currentUser
    if (!user) return
    const token = await user.getIdToken()
    await fetch('/api/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ notificationId: id }),
    })
  } catch (err) {
    // In-app notification is already saved; only the phone buzz failed.
    console.error('Push send failed (in-app notification still saved):', err)
  }
}
