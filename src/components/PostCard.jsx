import { Link } from 'react-router-dom'
import { BadgeCheck } from 'lucide-react'
import ImageCarousel from './ImageCarousel'
import ShareButton from './ShareButton'
import { DETAIL_LABELS } from '../data/postTemplates'
import { formatPrice } from '../utils/price'
import { linkify } from '../utils/linkify'

const CHIP_KEYS = ['serves', 'availability', 'guests', 'condition', 'when']
const LINE_KEYS = ['ingredients', 'amenities', 'note']

function ago(ts) {
  try {
    const s = Math.max(0, (Date.now() - ts.toMillis()) / 1000)
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + 'm'
    if (s < 86400) return Math.floor(s / 3600) + 'h'
    if (s < 7 * 86400) return Math.floor(s / 86400) + 'd'
    return ts.toDate().toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
  } catch (e) {
    return ''
  }
}

export default function PostCard({ post, hideHeader, children }) {
  const details = post.details && typeof post.details === 'object' ? post.details : {}
  const chips = CHIP_KEYS.filter((k) => details[k])
  const lines = LINE_KEYS.filter((k) => details[k])
  const hasPin = typeof post.lat === 'number' && typeof post.lng === 'number'
  const canShare = post.status === 'approved' && Boolean(post.id)
  const shareTitle = post.title || post.placeName
  const shareText =
    post.placeName +
    (post.title ? ': ' + post.title : '') +
    (post.price ? ' - ' + formatPrice(post.price) : '')

  return (
    <article className="border-b border-white/10 pb-5">
      {!hideHeader && (
        <Link to={'/b/' + post.placeId} className="flex items-center gap-3 py-3">
          <img
            src={post.placeLogo}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full border border-white/10 object-cover"
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-sm font-semibold">
              <span className="truncate">{post.placeName}</span>
              <BadgeCheck className="h-4 w-4 shrink-0 text-futa-400" />
            </p>
            <p className="text-xs text-white/40">{ago(post.createdAt)}</p>
          </div>
        </Link>
      )}

      <ImageCarousel images={post.images} />

            {Array.isArray(post.options) && post.options.some((o) => o.name || o.price) && (
        <ul className="mt-3 space-y-1 text-sm">
          {post.options.map((o, i) => (
            <li key={i} className="flex justify-between gap-3 text-white/80">
              <span className="min-w-0 truncate"><span className="text-white/40">{i + 1}.</span> {o.name}</span>
              {o.price && <span className="shrink-0 font-semibold text-futa-400">{formatPrice(o.price)}</span>}
            </li>
          ))}
        </ul>
      )}

      {(post.title || post.price) && (
        <div className="mt-3 flex items-start justify-between gap-3">
          <p className="min-w-0 text-lg font-bold leading-snug">{post.title}</p>
          {post.price && (
            <span className="shrink-0 rounded-full bg-futa-400/15 px-3 py-1 text-sm font-semibold text-futa-400">
              {formatPrice(post.price)}
            </span>
          )}
        </div>
      )}

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((k) => (
            <span
              key={k}
              className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/80"
            >
              <span className="text-white/40">{DETAIL_LABELS[k]}</span> {details[k]}
            </span>
          ))}
        </div>
      )}

      {lines.map((k) => (
        <p key={k} className="mt-3 text-sm text-white/80">
          <span className="block text-xs uppercase tracking-wide text-white/40">
            {DETAIL_LABELS[k]}
          </span>
          {linkify(details[k])}
        </p>
      ))}

      {post.caption && (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-white/80">
          {linkify(post.caption)}
        </p>
      )}

      {hideHeader && <p className="mt-2 text-xs text-white/40">{ago(post.createdAt)}</p>}

      {(hasPin || canShare) && (
        <div className="mt-3 flex items-center gap-3">
          {hasPin && (
            <Link
              to={'/?lat=' + post.lat + '&lng=' + post.lng}
              className="block min-w-0 flex-1 rounded-lg bg-futa-400 py-2.5 text-center text-sm font-medium text-ink"
            >
              Get directions
            </Link>
          )}
          {canShare && (
            <ShareButton path={'/p/' + post.id} title={shareTitle} text={shareText} />
          )}
        </div>
      )}

      {children}
    </article>
  )
}