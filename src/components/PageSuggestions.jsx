import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck } from 'lucide-react'
import { kindLabel } from '../data/account'
import { fold, loadPages } from '../utils/pagesIndex'

export default function PageSuggestions({ query }) {
  const [pages, setPages] = useState(null)
  const started = useRef(false)
  const q = fold(String(query || '').trim())
  const active = q.length >= 2

  useEffect(() => {
    if (!active || started.current) return
    started.current = true
    loadPages()
      .then((list) => setPages(list))
      .catch((err) => {
        console.error('Page suggestions load failed:', err)
        started.current = false
      })
  }, [active])

  const matches = useMemo(() => {
    if (!pages || !active) return []
    const out = []
    pages.forEach((p) => {
      const i = fold(p.name).indexOf(q)
      if (i >= 0) out.push([i === 0 ? 0 : 1, p])
    })
    out.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name))
    return out.slice(0, 4).map((x) => x[1])
  }, [pages, q, active])

  if (matches.length === 0) return null

  return (
    <div className="relative z-30">
      <div className="absolute inset-x-0 top-0 px-4 sm:px-6">
        <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-white/10 bg-black shadow-lg">
          <p className="px-3 pt-2 text-xs text-white/40">Pages on Discover</p>
          <ul className="divide-y divide-white/10">
            {matches.map((p) => (
              <li key={p.id}>
                <Link to={'/b/' + p.id} className="flex items-center gap-3 px-3 py-2.5">
                  <img
                    src={p.logoUrl}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-full border border-white/10 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-sm font-semibold">
                      <span className="truncate">{p.name}</span>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-futa-400" />
                    </p>
                    <p className="truncate text-xs text-white/50">
                      {kindLabel(p.category)} - {p.locationNote}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}