import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import { withTimeout } from '../utils/withTimeout'
import MenuManager from './MenuManager'

const ADMIN_UID = import.meta.env.VITE_ADMIN_UID
const ORDER = { pending: 0, rejected: 1, approved: 2 }

export default function PlacesAdmin() {
  const { currentUser } = useAuth()
  const isAdmin = Boolean(ADMIN_UID) && Boolean(currentUser) && currentUser.uid === ADMIN_UID

  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  const [msg, setMsg] = useState('')
  const [view, setView] = useState('waiting')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const snap = await withTimeout(getDocs(query(collection(db, 'places'), limit(100))))
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      list.sort(
        (a, b) =>
          (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3) ||
          String(a.name).localeCompare(String(b.name))
      )
      setItems(list)
      setStatus('ready')
    } catch (err) {
      console.error('Places admin load failed:', err)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin, load])

  async function review(id, next) {
    setMsg('')
    try {
      await withTimeout(updateDoc(doc(db, 'places', id), { status: next }))
      await load()
    } catch (err) {
      console.error('Place review failed:', err)
      setMsg('Could not update. Try again.')
    }
  }

  async function removeAll(p) {
    if (!window.confirm('Delete "' + p.name + '" and all its posts?')) return
    setMsg('')
    try {
      const posts = await withTimeout(
        getDocs(query(collection(db, 'placePosts'), where('placeId', '==', p.id)))
      )
      await Promise.all(posts.docs.map((d) => deleteDoc(d.ref)))
      const menu = await withTimeout(getDocs(collection(db, 'places', p.id, 'menu')))
      await Promise.all(menu.docs.map((d) => deleteDoc(d.ref)))
      await withTimeout(deleteDoc(doc(db, 'places', p.id)))
      await load()
    } catch (err) {
      console.error('Place delete failed:', err)
      setMsg('Could not delete everything. Check the list and try again.')
    }
  }

  if (!isAdmin) return null

  const pendingCount = items.filter((p) => p.status === 'pending').length
  const shown = items.filter((p) => (view === 'waiting' ? p.status === 'pending' : p.status !== 'pending'))

  return (
    <section className="mt-10 border-t border-white/10 pt-6">
      <h2 className="text-base font-semibold">
        Places (admin){pendingCount > 0 ? ' - ' + pendingCount + ' waiting' : ''}
      </h2>
            <div className="mt-3 flex gap-2">
        {[['waiting', 'Waiting' + (pendingCount ? ' (' + pendingCount + ')' : '')], ['manage', 'Manage']].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setView(k)}
            className={'rounded-full px-4 py-1.5 text-sm ' + (view === k ? 'bg-futa-400 font-semibold text-ink' : 'border border-white/20')}
          >
            {label}
          </button>
        ))}
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-amber-400">{msg}</p>}
      {status === 'loading' && <p className="mt-3 text-sm text-white/50">Loading...</p>}
      {status === 'error' && (
        <p className="mt-3 text-sm text-red-400">Could not load places.</p>
      )}
      {status === 'ready' && shown.length === 0 && (
        <p className="mt-3 text-sm text-white/50">Nothing here.</p>
      )}

      <ul className="mt-4 space-y-4">
        {shown.map((p) => (
          <li key={p.id} className="rounded-xl border border-white/10 p-4">
            <div className="flex items-center gap-3">
              <img
                src={p.logoUrl}
                alt=""
                className="h-12 w-12 rounded-full border border-white/10 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="text-xs text-white/50">{p.category} - {p.status}</p>
              </div>
            </div>

            {p.tagline && <p className="mt-3 text-sm text-white/80">{p.tagline}</p>}
            {p.story && <p className="mt-2 whitespace-pre-line text-sm text-white/60">{p.story}</p>}
            {p.hours && <p className="mt-2 text-sm text-white/60">Hours: {p.hours}</p>}
            <p className="mt-2 text-sm text-white/60">Spot: {p.locationNote}</p>
            <p className="mt-2 text-sm text-white/60">
              WhatsApp: {p.whatsapp ? '0' + p.whatsapp.slice(3) : 'none'}
              {p.whatsapp && (
                <>
                  {' '}
                  <a
                    href={'https://wa.me/' + p.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-futa-400 underline"
                  >
                    Open chat to verify
                  </a>
                </>
              )}
            </p>
            {p.menuText && (
              <p className="mt-2 whitespace-pre-line text-sm text-white/60">{p.menuText}</p>
            )}
            {Array.isArray(p.menuImages) && p.menuImages.length > 0 && (
              <div className="mt-2 flex gap-2">
                {p.menuImages.map((u) => (
                  <img key={u} src={u} alt="" className="h-16 w-16 rounded-lg object-cover" />
                ))}
              </div>
            )}
            {p.coverUrl && (
              <img src={p.coverUrl} alt="" className="mt-3 h-24 w-full rounded-lg object-cover" />
            )}

            <Link
              to={'/?lat=' + p.lat + '&lng=' + p.lng}
              className="mt-3 block text-sm text-futa-400 underline"
            >
              View on map
            </Link>

            <MenuManager placeId={p.id} category={p.category} canAdd={false} />

            <div className="mt-4 flex flex-wrap gap-2">
              {p.status !== 'approved' && (
                <button
                  type="button"
                  onClick={() => review(p.id, 'approved')}
                  className="rounded-full bg-futa-400 px-4 py-1.5 text-sm font-semibold text-ink"
                >
                  Approve
                </button>
              )}
              {p.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => review(p.id, 'rejected')}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-sm"
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                onClick={() => removeAll(p)}
                className="rounded-full border border-red-400/50 px-4 py-1.5 text-sm text-red-400"
              >
                Delete place and posts
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}