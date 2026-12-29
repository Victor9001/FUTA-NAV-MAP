# FUTA Nav notification sender (Cloud Functions — NOT deployed)

> **Not the live sender.** Deploying these functions needs a billing
> account on the Firebase project (Cloud Build and Artifact Registry
> refuse to enable without one), and this project has none. The live
> push sender is the Vercel serverless function in `api/send-push.js`
> — see `api/README.md`. This folder is kept so the functions can be
> deployed later if billing is ever added.

Cloud Functions (2nd gen) that send push notifications when an event or a
Discover post is approved, and create the matching in-app notification.

## What it does

- `onEventApproved` — when an `events` document changes status to
  `approved`, it creates `notifications/event_<eventId>`.
- `onPostApproved` — same for `placePosts` → `notifications/post_<postId>`.
- `onNotificationCreated` — when a `notifications` document is created,
  it sends an FCM push to every token stored in `users/{uid}.fcmTokens`
  (saved by the web app when a user taps "Enable push notifications").

The notification document id is deterministic, so if the web app already
created it on approval, this write just merges into the same document —
no duplicates, and the push still goes out once.

## Deploy (Victor — do this once, from your PC)

1. Install the Firebase CLI and sign in with the Google account that owns
   the `futa-nav` Firebase project:
   `npm install -g firebase-tools` then `firebase login`
2. From the repo root, point the CLI at the project:
   `firebase use futa-nav`
3. Install the function dependencies:
   `cd functions && npm install && cd ..`
4. Deploy only the functions:
   `firebase deploy --only functions`

No service-account key file is needed: the functions run with the
project's default service account, which the Firebase CLI sets up.
Do NOT commit any service-account JSON to this repo.

## Before push can reach anyone

1. Firebase console > Project settings > Cloud Messaging > Web Push
   certificates: create a key pair and copy the key into
   `VITE_FCM_VAPID_KEY` (Vercel env vars for production, `.env.local`
   for local dev). The web app cannot get a push token without it.
2. Deploy the functions above.
3. Redeploy the site (the live site has not deployed `main` since the
   Dec 26 merge — fix the Vercel production deploy first, or this will
   not be live either).

## Test after deploy

1. Sign in on the site, open the bell, tap "Enable push notifications",
   allow the browser prompt. A token is saved under `users/{uid}`.
2. As the admin, approve an event or a Discover post.
3. The bell should show the new notification, and the device should
   receive a push notification (even with the site closed).
