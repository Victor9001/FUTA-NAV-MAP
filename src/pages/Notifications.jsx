import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import {
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import {
  enablePushNotifications,
  pushPermission,
  pushSupported,
} from '../utils/pushNotifications'

function fmtWhen(ts) {
  try {
    return ts.toDate().toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function Notifications() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const uid = currentUser ? currentUser.uid : null
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading')
  const [pushMsg, setPushMsg] = useState('')
  const [pushDetail, setPushDetail] = useState('')
  const [pushWarning, setPushWarning] = useState('')
  const [pushBusy, setPushBusy] = useState(false)
  const [pushOn, setPushOn] = useState(false)

  // Same `notifications` collection and query the old dropdown used:
  // global list, newest first, read state per user in `readBy`.
  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(30))
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setStatus('ready')
      },
      (err) => {
        console.error('Notifications load failed:', err)
        setStatus('error')
      }
    )
    return unsub
  }, [])

  const unread = items.filter((n) => (uid ? !(n.readBy || []).includes(uid) : true))
  const unreadCount = unread.length

  function handleClose() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  async function markRead(n) {
    if (!uid || (n.readBy || []).includes(uid)) return
    try {
      await updateDoc(doc(db, 'notifications', n.id), { readBy: arrayUnion(uid) })
    } catch (err) {
      console.error('Mark notification read failed:', err)
    }
  }

  async function markAllRead() {
    if (!uid || unreadCount === 0) return
    try {
      const batch = writeBatch(db)
      unread.forEach((n) => batch.update(doc(db, 'notifications', n.id), { readBy: arrayUnion(uid) }))
      await batch.commit()
    } catch (err) {
      console.error('Mark all notifications read failed:', err)
    }
  }

  async function enablePush() {
    setPushMsg('')
    setPushDetail('')
    setPushWarning('')
    setPushBusy(true)
    const res = await enablePushNotifications(uid)
    setPushMsg(res.message)
    if (res.detail) setPushDetail(res.detail)
    if (res.warning) setPushWarning(res.warning)
    if (res.ok) setPushOn(true)
    setPushBusy(false)
  }

  const pushState = !pushSupported()
    ? 'unsupported'
    : pushOn || pushPermission() === 'granted'
      ? 'on'
      : 'off'

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Notifications</h1>
          <p className="mt-1 text-sm text-white/60">
            New events and Discover posts show up here when they are approved.
          </p>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          {uid && unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-futa-400 hover:text-white"
            >
              Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close notifications"
            className="rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-white/10 p-4">
        <h2 className="text-base font-semibold">Push notifications</h2>
        {pushState === 'unsupported' ? (
          <p className="mt-2 text-sm text-white/40">Push notifications are not supported in this browser.</p>
        ) : pushState === 'on' ? (
          <p className="mt-2 text-sm text-futa-400">Push notifications on for this device.</p>
        ) : !uid ? (
          <p className="mt-2 text-sm text-white/50">Sign in to turn on push notifications for this device.</p>
        ) : (
          <button
            type="button"
            onClick={enablePush}
            disabled={pushBusy}
            className="mt-3 w-full rounded-lg bg-futa-400 py-2.5 text-sm font-medium text-ink disabled:opacity-60"
          >
            {pushBusy ? 'Turning on…' : 'Enable push notifications'}
          </button>
        )}
        {pushMsg && (
          <p role="status" className="mt-3 text-sm text-white/70">
            {pushMsg}
          </p>
        )}
        {pushDetail && <p className="mt-1 text-xs text-white/40">{pushDetail}</p>}
        {pushWarning && (
          <p role="status" className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-sm text-amber-300">
            {pushWarning}
          </p>
        )}
      </section>

      {status === 'loading' && (
        <div role="status" aria-label="Loading notifications" className="mt-10 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      )}
      {status === 'error' && (
        <p className="mt-6 text-sm text-red-400">Could not load notifications. Try again in a moment.</p>
      )}

      {status === 'ready' && items.length === 0 && (
        <p className="mt-10 text-center text-sm text-white/50">
          No notifications yet. New events and Discover posts will show up here.
        </p>
      )}

      {status === 'ready' && items.length > 0 && (
        <ul className="mt-6">
          {items.map((n) => {
            const isUnread = uid ? !(n.readBy || []).includes(uid) : true
            return (
              <li key={n.id} className={isUnread ? 'bg-white/5' : ''}>
                <Link
                  to={n.link || '/events'}
                  onClick={() => markRead(n)}
                  className="block border-b border-white/5 px-4 py-3 transition hover:bg-white/5"
                >
                  <p className="text-sm font-medium leading-snug">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-xs text-white/60">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-white/40">
                    {n.type === 'post' ? 'Discover post' : 'Event'}
                    {n.createdAt ? ` · ${fmtWhen(n.createdAt)}` : ''}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
