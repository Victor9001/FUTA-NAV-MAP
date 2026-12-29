/**
 * Shared Firebase Admin setup for the Vercel serverless functions.
 *
 * Uses the FIREBASE_SERVICE_ACCOUNT env var (the whole service-account
 * JSON for the futa-nav project — see api/README.md). The file is
 * named with a leading underscore so Vercel does not treat it as a
 * route; it is only imported by api/*.js functions.
 */
import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'

export function getAdmin() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set')
    initializeApp({ credential: cert(JSON.parse(raw)) })
  }
  return {
    auth: getAuth(),
    // The project's Firestore database is literally named "default",
    // not "(default)", so the Admin SDK must be told the name —
    // getFirestore() with no database id reads the "(default)"
    // database, which does not exist, and every lookup silently
    // returns "not found" (link previews fell back to the generic
    // image; the push sender would find no tokens).
    db: getFirestore(getApp(), 'default'),
    messaging: getMessaging(),
  }
}
