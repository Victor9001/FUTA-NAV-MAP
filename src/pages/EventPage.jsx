import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import { EventCard } from './Events'

export default function EventPage() {
  const { id } = useParams()
  const [ev, setEv] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let alive = true
    async function run() {
      setStatus('loading')
      try {
        const snap = await withTimeout(getDoc(doc(db, 'events', id)))
        if (!alive) return
        if (!snap.exists()) {
          setStatus('missing')
          return
        }
        setEv({ id: snap.id, ...snap.data() })
        setStatus('ready')
      } catch (err) {
        if (!alive) return
        console.error('Event load failed:', err)
        setStatus(err && err.code === 'permission-denied' ? 'missing' : 'error')
      }
    }
    run()
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    if (!ev) return undefined
    const old = document.title
    document.title = ev.title + ' | FUTA Nav Events'
    return () => {
      document.title = old
    }
  }, [ev])

  const end = ev && ev.expiresAt && ev.expiresAt.toMillis ? ev.expiresAt.toMillis() : 0
  const passed = ev && end > 0 && end < Date.now()

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      {status === 'loading' && (
        <div role="status" aria-label="Loading" className="mt-10 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      )}
      {status === 'error' && (
        <p className="text-sm text-red-400">Could not load this event. Try again in a moment.</p>
      )}
      {status === 'missing' && (
        <p className="text-sm text-white/70">This event is not available.</p>
      )}
      {status === 'ready' && ev && (
        <ul>
          <EventCard
            ev={ev}
            isAdmin={false}
            note={passed ? 'This event has already happened.' : ''}
          />
        </ul>
      )}
      {status !== 'loading' && (
        <Link
          to="/events"
          className="mt-6 block rounded-lg border border-white/20 py-2.5 text-center text-sm font-medium"
        >
          See more events
        </Link>
      )}
    </div>
  )
}