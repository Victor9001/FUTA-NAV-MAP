import { useCallback, useEffect, useState } from 'react'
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
import PostCard from './PostCard'
import { notifyPublish, postNotification } from '../utils/notifications'

const ADMIN_UID = import.meta.env.VITE_ADMIN_UID

export default function PostsAdmin() {
  const { currentUser } = useAuth()
  const isAdmin = Boolean(ADMIN_UID) && Boolean(currentUser) && currentUser.uid === ADMIN_UID

  const [items, setItems] = useState([])
  const [msg, setMsg] = useState('')
  const [view, setView] = useState('waiting')

  const load = useCallback(async () => {
    try {
      const snap = await withTimeout(
        getDocs(query(collection(db, 'placePosts'), where('status', '==', view === 'waiting' ? 'pending' : 'approved'), limit(50)))
      )
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error('Posts admin load failed:', err)
      setMsg('Could not load posts.')
    }
 }, [view])

  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin, load])

  async function review(id, next) {
    setMsg('')
    try {
      await withTimeout(updateDoc(doc(db, 'placePosts', id), { status: next }))
      if (next === 'approved') {
        // Published: notify everyone. Best-effort — a notification
        // failure must never undo the approval.
        const post = items.find((p) => p.id === id)
        if (post) await notifyPublish(postNotification(post))
      }
      await load()
      window.dispatchEvent(new Event('places:refresh'))
    } catch (err) {
      console.error('Post review failed:', err)
      setMsg('Could not update. Try again.')
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this post?')) return
    setMsg('')
    try {
      await withTimeout(deleteDoc(doc(db, 'placePosts', id)))
      await load()
    } catch (err) {
      console.error('Post delete failed:', err)
      setMsg('Could not delete. Try again.')
    }
  }

  if (!isAdmin) return null

  return (
    <section className="mt-10 border-t border-white/10 pt-6">
      <h2 className="text-base font-semibold">{view === 'waiting' ? 'Posts waiting' : 'Live posts'} ({items.length})</h2>
      <div className="mt-3 flex gap-2">
        {[['waiting', 'Waiting'], ['manage', 'Manage']].map(([k, label]) => (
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
      {items.length === 0 && <p className="mt-3 text-sm text-white/50">Nothing here.</p>}
      <div className="mt-3">
        {items.map((p) => (
          <PostCard key={p.id} post={p}>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => review(p.id, 'approved')}
                className="rounded-full bg-futa-400 px-4 py-1.5 text-sm font-semibold text-ink"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => review(p.id, 'rejected')}
                className="rounded-full border border-white/20 px-4 py-1.5 text-sm"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="rounded-full border border-red-400/50 px-4 py-1.5 text-sm text-red-400"
              >
                Delete
              </button>
            </div>
          </PostCard>
        ))}
      </div>
    </section>
  )
}