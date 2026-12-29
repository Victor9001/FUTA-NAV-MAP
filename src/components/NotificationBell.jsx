import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'

/**
 * Header bell: a link to the dedicated /notifications page, with an
 * unread badge. It used to open an absolutely-positioned dropdown panel
 * over the map, which overlapped the map controls on phones — so the
 * panel is gone and the list lives on its own page now. The badge still
 * needs the live list, so this component keeps the same `notifications`
 * query (newest 30) and counts unread items for the signed-in user.
 */
export default function NotificationBell() {
  const { currentUser } = useAuth()
  const uid = currentUser ? currentUser.uid : null
  const [items, setItems] = useState([])

  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(30))
    const unsub = onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Notifications load failed:', err)
    )
    return unsub
  }, [])

  const unreadCount = items.filter((n) => (uid ? !(n.readBy || []).includes(uid) : true)).length

  return (
    <Link
      to="/notifications"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      className="relative rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-futa-400 px-1 text-[10px] font-bold text-ink">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}
