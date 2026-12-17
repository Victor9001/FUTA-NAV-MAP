import { useCallback, useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import { withTimeout } from '../utils/withTimeout'
import PostCard from './PostCard'

const ADMIN_UID = import.meta.env.VITE_ADMIN_UID
const STATUS_TEXT = { pending: 'Waiting for approval', rejected: 'Not approved' }

export default function PlacesFeed() {
  const { currentUser } = useAuth()
  const uid = currentUser ? currentUser.uid : null
  const isAdmin = Boolean(ADMIN_UID) && uid === ADMIN_UID

  const [posts, setPosts] = useState([])
  const [mine, setMine] = useState([])
  const [status, setStatus] = useState('loading')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    try {
      const snap = await withTimeout(
        getDocs(
          query(
            collection(db, 'placePosts'),
            where('status', '==', 'approved'),
            orderBy('createdAt', 'desc'),
            limit(30)
          )
        )
      )
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setStatus('ready')
    } catch (err) {
      console.error('Feed load failed:', err)
      setStatus('error')
    }
    if (!uid) {
      setMine([])
      return
    }
    try {
      const m = await withTimeout(
        getDocs(query(collection(db, 'placePosts'), where('submittedByUid', '==', uid), limit(20)))
      )
      setMine(
        m.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.status !== 'approved')
      )
    } catch (err) {
      console.error('My posts load failed:', err)
    }
  }, [uid])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    function again() {
      load()
    }
    window.addEventListener('places:refresh', again)
    return () => window.removeEventListener('places:refresh', again)
  }, [load])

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

  function deleteButton(p) {
    if (!uid || !(p.submittedByUid === uid || isAdmin)) return null
    return (
      <button
        type="button"
        onClick={() => remove(p.id)}
        className="mt-3 text-sm text-red-400 underline"
      >
        Delete post
      </button>
    )
  }

  return (
    <section className="mt-8">
      {msg && <p role="status" className="mb-3 text-sm text-amber-400">{msg}</p>}

      {mine.length > 0 && (
        <div className="mb-8">
          <h2 className="text-base font-semibold">Your posts</h2>
          <div className="mt-2">
            {mine.map((p) => (
              <PostCard key={p.id} post={p}>
                <p className="mt-2 text-xs text-white/50">{STATUS_TEXT[p.status] || p.status}</p>
                {deleteButton(p)}
              </PostCard>
            ))}
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div role="status" aria-label="Loading posts" className="flex justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      )}
      {status === 'error' && (
        <p className="text-sm text-red-400">Could not load posts. Try again in a moment.</p>
      )}
      {status === 'ready' && posts.length === 0 && (
        <p className="text-sm text-white/50">No posts yet.</p>
      )}
      {status === 'ready' &&
        posts.map((p) => (
          <PostCard key={p.id} post={p}>
            {deleteButton(p)}
          </PostCard>
        ))}
    </section>
  )
}