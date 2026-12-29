import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firestore'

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
 */
export async function notifyPublish(payload) {
  try {
    await createNotification(payload)
  } catch (err) {
    console.error('Notification create failed (approval still went through):', err)
  }
}
