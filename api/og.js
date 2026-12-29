/**
 * FUTA Nav link previews — Open Graph page for one event, Discover
 * post, or business page.
 *
 * Crawlers (WhatsApp, X/Twitter, Facebook, Telegram...) do not run
 * JavaScript, so sharing a futanav.site link used to show the generic
 * webapp image for every post. Vercel rewrites bot requests for
 * /e/:id, /p/:id and /b/:id to this function (see vercel.json); it
 * reads the post or place from Firestore and returns a small HTML
 * page whose Open Graph tags carry its own title, description and
 * photo. Real visitors are never sent here — they get the app as
 * normal.
 *
 * Uses the same FIREBASE_SERVICE_ACCOUNT env var as api/send-push.js.
 * If the post or place is missing or has no photo, it falls back to
 * the generic FUTA Nav tags so the share still looks right.
 */
import { getAdmin } from './_admin.js'

const SITE = 'https://futanav.site'
const DEFAULT_IMAGE = `${SITE}/og-image.png`
const DEFAULT_TITLE = 'FUTA Nav | FUTA Campus Map and Walking Directions'
const DEFAULT_DESC = 'Find your way around FUTA. Search any building and get real walking directions.'

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function absUrl(u) {
  if (!u) return ''
  if (/^https?:\/\//i.test(u)) return u
  return SITE + (u.startsWith('/') ? u : `/${u}`)
}

export default async function handler(req, res) {
  const type = req.query.type === 'post' ? 'post' : req.query.type === 'place' ? 'place' : 'event'
  const id = String(req.query.id || '')
  const prefix = type === 'post' ? 'p' : type === 'place' ? 'b' : 'e'
  const pageUrl = `${SITE}/${prefix}/${encodeURIComponent(id)}`

  let title = DEFAULT_TITLE
  let desc = DEFAULT_DESC
  let image = DEFAULT_IMAGE

  if (id) {
    try {
      const { db } = getAdmin()
      const collection = type === 'post' ? 'placePosts' : type === 'place' ? 'places' : 'events'
      const snap = await db.collection(collection).doc(id).get()
      if (snap.exists) {
        const d = snap.data()
        if (type === 'post') {
          title = d.title ? `${d.title} | FUTA Nav` : DEFAULT_TITLE
          desc = d.caption || (d.placeName ? `At ${d.placeName} — FUTA Nav` : DEFAULT_DESC)
          const first = Array.isArray(d.images) ? d.images[0] : ''
          if (first) image = absUrl(first)
        } else if (type === 'place') {
          title = d.name ? `${d.name} | FUTA Nav` : DEFAULT_TITLE
          desc =
            d.tagline ||
            (d.category ? `${d.category[0].toUpperCase()}${d.category.slice(1)} on FUTA Nav` : DEFAULT_DESC)
          if (d.coverUrl || d.logoUrl) image = absUrl(d.coverUrl || d.logoUrl)
        } else {
          title = d.title ? `${d.title} | FUTA Nav` : DEFAULT_TITLE
          desc = d.details || d.locationNote || DEFAULT_DESC
          if (d.imageUrl) image = absUrl(d.imageUrl)
        }
      }
    } catch (err) {
      // Fall through with the default tags — a share must never break.
      console.error('OG lookup failed:', err)
    }
  }

  title = title.slice(0, 120)
  desc = desc.replace(/\s+/g, ' ').trim().slice(0, 200) || DEFAULT_DESC

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<meta property="og:type" content="website" />
<meta property="og:site_name" content="FUTA Nav" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(image)}" />
<meta property="og:url" content="${esc(pageUrl)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${esc(image)}" />
<meta http-equiv="refresh" content="0; url=${esc(pageUrl)}" />
</head>
<body>
<p><a href="${esc(pageUrl)}">Open on FUTA Nav</a></p>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  return res.status(200).send(html)
}
