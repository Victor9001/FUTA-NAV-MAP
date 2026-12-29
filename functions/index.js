/**
 * FUTA Nav notification sender (Firebase Cloud Functions, 2nd gen).
 *
 * NOT DEPLOYED yet — see README.md. Deploying needs Victor in the
 * Firebase console / CLI (it uses the project's default service account,
 * so no key file has to be created or committed).
 *
 * How it works:
 * 1. When an event or Discover post is APPROVED (status -> 'approved'),
 *    onEventApproved / onPostApproved creates the matching in-app
 *    notification document in `notifications` (id `event_<id>` /
 *    `post_<id>`, merge — so a client-side write on approval can never
 *    duplicate it).
 * 2. When a `notifications` document is created, onNotificationCreated
 *    sends an FCM push to every token stored in users/{uid}.fcmTokens.
 *
 * Tokens are saved by the web app when a signed-in user taps "Enable
 * push notifications" (see src/utils/pushNotifications.js). Invalid /
 * unregistered tokens are removed from the user document so they are
 * not retried forever.
 */
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore')
const { initializeApp } = require('firebase-admin/app')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')
const { getMessaging } = require('firebase-admin/messaging')

const app = initializeApp()

// The project's Firestore database is literally named "default",
// not "(default)" — getFirestore() with no database id reads the
// "(default)" database, which does not exist, so every lookup
// silently returns "not found".
const db = getFirestore(app, 'default')
const messaging = getMessaging()

async function createNotificationDoc(type, refId, title, body, link) {
  await db
    .collection('notifications')
    .doc(`${type}_${refId}`)
    .set(
      {
        type,
        refId,
        title,
        body: body || '',
        link,
        readBy: [],
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    )
}

exports.onEventApproved = onDocumentUpdated('events/{eventId}', async (event) => {
  const before = event.data.before.data()
  const after = event.data.after.data()
  if (before.status === 'approved' || after.status !== 'approved') return
  await createNotificationDoc(
    'event',
    event.params.eventId,
    `New event: ${after.title}`,
    after.locationNote || '',
    `/e/${event.params.eventId}`
  )
})

exports.onPostApproved = onDocumentUpdated('placePosts/{postId}', async (event) => {
  const before = event.data.before.data()
  const after = event.data.after.data()
  if (before.status === 'approved' || after.status !== 'approved') return
  await createNotificationDoc(
    'post',
    event.params.postId,
    `New post: ${after.title}`,
    after.placeName ? `At ${after.placeName}` : '',
    `/p/${event.params.postId}`
  )
})

exports.onNotificationCreated = onDocumentCreated('notifications/{notificationId}', async (event) => {
  const snap = event.data
  if (!snap) return
  const n = snap.data()

  // Collect every stored FCM token (users/{uid}.fcmTokens).
  const usersSnap = await db.collection('users').select('fcmTokens').get()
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
  if (tokens.length === 0) return

  const message = {
    notification: { title: n.title, body: n.body || '' },
    data: { link: n.link || '/events', type: n.type || '', refId: n.refId || '' },
    tokens,
  }
  const res = await messaging.sendEachForMulticast(message)

  // Drop tokens FCM says are no longer valid.
  const dead = []
  res.responses.forEach((r, i) => {
    if (!r.success && r.error && r.error.code === 'messaging/registration-token-not-registered') {
      dead.push(tokens[i])
    }
  })
  for (const token of dead) {
    const uid = tokenOwner.get(token)
    if (uid) {
      await db
        .collection('users')
        .doc(uid)
        .update({ fcmTokens: FieldValue.arrayRemove(token) })
        .catch(() => {})
    }
  }
})
