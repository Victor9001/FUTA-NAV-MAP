import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Search, X } from 'lucide-react'
import { KINDS, kindLabel } from '../data/account'
import { fold, loadPages } from '../utils/pagesIndex'

export default function PlacesSearch({ onActive }) {
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [pages, setPages] = useState(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const started = useRef(false)

  const active = q.trim().length > 0 || kind !== ''

  useEffect(() => {
    onActive(active)
  }, [active, onActive])

  useEffect(() => {
    return () => onActive(false)
  }, [onActive])

  useEffect(() => {
    if (!active || started.current) return
    started.current = true
    setLoading(true)
    setFailed(false)
    loadPages()
      .then((list) => setPages(list))
      .catch((err) => {
        console.error('Page search load failed:', err)
        started.current = false
        setFailed(true)
      })
      .finally(() => setLoading(false))
  }, [active, attempt])

  const results = useMemo(() => {
    if (!pages) return []
    const t = fold(q.trim())
    const scored = []
    pages.forEach((p) => {
      if (kind && p.category !== kind) return
      if (!t) {
        scored.push([2, p])
        return
      }
      const name = fold(p.name)
      let score = -1
      if (name.indexOf(t) === 0) score = 0
      else if (name.indexOf(t) > 0) score = 1
      else if (fold(p.tagline + ' ' + p.locationNote + ' ' + kindLabel(p.category)).indexOf(t) >= 0) score = 2
      if (score >= 0) scored.push([score, p])
    })
    scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name))
    return scored.map((x) => x[1])
  }, [pages, q, kind])

  return (
    <div className="mt-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <input
          type="text"
          enterKeyHint="search"
          aria-label="Search Pages"
          placeholder="Search restaurants, hotels, churches..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-9 pr-9 text-sm text-white outline-none focus:border-futa-400"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQ('')}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-white/60"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div
        className="mt-3 flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: 'none' }}
      >
        {KINDS.map((k) => (
          <button
            key={k[0]}
            type="button"
            aria-pressed={kind === k[0]}
            onClick={() => setKind(kind === k[0] ? '' : k[0])}
            className={
              'shrink-0 rounded-full border px-3 py-1 text-sm ' +
              (kind === k[0]
                ? 'border-futa-400 bg-futa-400/15 text-futa-400'
                : 'border-white/15 text-white/70')
            }
          >
            {k[1]}
          </button>
        ))}
      </div>

      {active && (
        <div className="mt-4">
          {loading && <p className="text-sm text-white/50">Searching...</p>}
          {failed && (
            <p className="text-sm text-red-400">
              Could not load Pages.{' '}
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className="underline">
                Try again
              </button>
            </p>
          )}
          {!loading && !failed && pages && results.length === 0 && (
            <p className="text-sm text-white/50">No Pages match that.</p>
          )}
          {results.length > 0 && (
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {results.map((p) => (
                <li key={p.id}>
                  <Link to={'/b/' + p.id} className="flex items-center gap-3 py-3">
                    <img
                      src={p.logoUrl}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-full border border-white/10 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-sm font-semibold">
                        <span className="truncate">{p.name}</span>
                        <BadgeCheck className="h-4 w-4 shrink-0 text-futa-400" />
                      </p>
                      <p className="truncate text-xs text-white/50">
                        {kindLabel(p.category)} - {p.locationNote}
                      </p>
                      {p.tagline && <p className="truncate text-xs text-white/70">{p.tagline}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}