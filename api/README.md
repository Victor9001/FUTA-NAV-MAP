# FUTA Nav push sender (Vercel) — the live one

`api/send-push.js` is a Vercel serverless function. When the admin
approves an event or a Discover post, the web app writes the in-app
notification to Firestore and then calls this endpoint, which sends the
FCM push to every saved token. It replaces the Cloud Functions in
`functions/` — those were never deployed because deploying them needs a
billing account on the Firebase project, and this project has none.
This way needs no billing: Vercel runs the function and FCM sending is
free.

`api/og.js` is the link-preview function: crawlers asking for
`/e/:id` or `/p/:id` are rewritten to it (see `vercel.json`), and it
returns a page whose Open Graph tags carry that post's own photo,
title and description, so shares show the post's image instead of the
generic webapp image. It uses the same service-account env var.

## Setup (Victor — do this once)

1. **Service account key** — Firebase console > Project settings >
   Service accounts > "Generate new private key". Save the downloaded
   JSON file. This key can read/write the project, so keep it secret and
   never commit it anywhere.
2. **Vercel env vars** — Vercel dashboard > the futa-nav project >
   Settings > Environment Variables, add these two (Production):
   - `FIREBASE_SERVICE_ACCOUNT` — paste the *whole* JSON from step 1.
   - `ADMIN_UID` — the admin's Firebase uid (same value as the
     `VITE_ADMIN_UID` var already there).
3. **Redeploy** — push this branch to `main` (or redeploy in Vercel).
   The endpoint is live at `/api/send-push` once deployed.

## How it stays safe

- The endpoint only accepts POSTs with a Firebase ID token, and only
  from the admin uid. Anyone else gets a 401/403.
- Each notification is marked `pushSent` after sending, so approving
  twice or retrying can never double-send.
- Tokens FCM reports as unregistered are removed from `users/{uid}`,
  so they are not retried forever.

## Test after setup

1. On the site, sign in, open the Notifications page, tap "Enable push
   notifications" and allow the browser prompt. A token is saved under
   `users/{uid}`.
2. As the admin, approve an event or a Discover post.
3. The bell / Notifications page should show it, and the phone should
   buzz with the push (even with the site closed).

If the push does not arrive, check the Vercel dashboard > Deployments >
the latest deployment > Functions > `api/send-push` logs — the error
there says which step failed (missing env var, bad service account,
or no tokens saved).
