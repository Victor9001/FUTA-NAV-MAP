import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  arrayUnion,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  doc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import {
  enablePushNotifications,
  pushPermission,
  pushSupported,
  setupForegroundMessaging,
} from '../utils/pushNotifications'

function fmtWhen(ts) {
  try {
    return ts.toDate().toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function NotificationBell() {
  const { currentUser } = useAuth()
  const uid = currentUser ? currentUser.uid : null
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [pushMsg, setPushMsg] = useState('')
  const [pushBusy, setPushBusy] = useState(false)
  const [pushOn, setPushOn] = useState(false)
  const [toast, setToast] = useState(null)
  const panelRef = useRef(null)

  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(30))
    const unsub = onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Notifications load failed:', err)
    )
    return unsub
  }, [])

  // Foreground push: show a small toast and keep the bell fresh.
  useEffect(() => {
    let unsub = () => {}
    setupForegroundMessaging((payload) => {
      const n = payload.notification || {}
      const link = (payload.data && payload.data.link) || '/events'
      setToast({ title: n.title || 'New update', body: n.body || '', link })
      setTimeout(() => setToast(null), 6000)
    }).then((u) => {
      unsub = u
    })
    return () => unsub()
  }, [])

  // Close the panel when tapping elsewhere.
  useEffect(() => {
    if (!open) return undefined
    function onDown(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open ])

  const unread = items.filter((n) => (uid ? !(n.readBy || []).includes(uid) : true))
  const unreadCount = unread.length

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
    setPushBusy(true)
    const res = await enablePushNotifications(uid)
    setPushMsg(res.message)
    if (res.ok) setPushOn(true)
    setPushBusy(false)
  }

  const pushState = !pushSupported()
    ? 'unsupported'
    : pushOn || pushPermission() === 'granted'
      ? 'on'
      : 'off'

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-futa-400 px-1 text-[10px] font-bold text-ink">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {toast && (
        <Link
          to={toast.link}
          onClick={() => setToast(null)}
          className="absolute right-0 top-11 z-30 w-72 rounded-xl border border-white/10 bg-ink p-3 text-left shadow-lg"
        >
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.body && <p className="mt-0.5 text-xs text-white/60">{toast.body}</p>}
        </Link>
      )}

      {open && (
        <div className="absolute right-0 top-11 z-30 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/10 bg-ink shadow-lg">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h2 className="text-sm font-semibold">Notifications</h2>
            {uid && unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs text-futa-400 hover:text-white">
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-white/50">
              No notifications yet. New events and Discover posts will show up here.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map((n) => {
                const isUnread = uid ? !(n.readBy || []).includes(uid) : true
                return (
                  <li key={n.id} className={isUnread ? 'bg-white/5' : ''}>
                    <Link
                      to={n.link || '/events'}
                      onClick={() => {
                        markRead(n)
                        setOpen(false)
                      }}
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

          <div className="border-t border-white/10 px-4 py-3">
            {pushState === 'unsupported' ? (
              <p className="text-xs text-white/40">Push notifications are not supported in this browser.</p>
            ) : pushState === 'on' ? (
              <p className="text-xs text-futa-400">Push notifications on for this device.</p>
            ) : !uid ? (
              <p className="text-xs text-white/50">Sign in to turn on push notifications for this device.</p>
            ) : (
              <button
                type="button"
                onClick={enablePush}
                disabled={pushBusy}
                className="w-full rounded-lg bg-futa-400 py-2 text-sm font-medium text-ink disabled:opacity-60"
              >
                {pushBusy ? 'Turning on…' : 'Enable push notifications'}
              </button>
            )}
            {pushMsg && <p role="status" className="mt-2 text-xs text-white/60">{pushMsg}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
