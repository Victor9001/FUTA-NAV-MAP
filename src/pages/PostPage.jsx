import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import PostCard from '../components/PostCard'

export default function PostPage() {
  const { id } = useParams()
  const [post, setPost] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let alive = true
    async function run() {
      setStatus('loading')
      try {
        const snap = await withTimeout(getDoc(doc(db, 'placePosts', id)))
        if (!alive) return
        if (!snap.exists()) {
          setStatus('missing')
          return
        }
        setPost({ id: snap.id, ...snap.data() })
        setStatus('ready')
      } catch (err) {
        if (!alive) return
        console.error('Post load failed:', err)
        setStatus(err && err.code === 'permission-denied' ? 'missing' : 'error')
      }
    }
    run()
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    if (!post) return undefined
    const old = document.title
    document.title = (post.title ? post.title + ' - ' : '') + post.placeName + ' | FUTA Nav'
    return () => {
      document.title = old
    }
  }, [post])

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      {status === 'loading' && (
        <div role="status" aria-label="Loading" className="mt-10 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      )}
      {status === 'error' && (
        <p className="text-sm text-red-400">Could not load this post. Try again in a moment.</p>
      )}
      {status === 'missing' && (
        <p className="text-sm text-white/70">This post is not available.</p>
      )}
      {status === 'ready' && post && <PostCard post={post} />}
      {status !== 'loading' && (
        <Link
          to="/events?tab=places"
          className="mt-6 block rounded-lg border border-white/20 py-2.5 text-center text-sm font-medium"
        >
          Discover more places in Akure
        </Link>
      )}
    </div>
  )
}