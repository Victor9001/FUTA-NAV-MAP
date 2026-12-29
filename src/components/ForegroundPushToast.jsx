import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { setupForegroundMessaging } from '../utils/pushNotifications'

/**
 * Foreground push toast. When the site is open and a push arrives, FCM
 * calls onMessage instead of showing a system notification, so we show
 * this toast instead.
 *
 * It used to render inside the notification bell as an absolutely
 * positioned overlay under the header, where it could cover the map and
 * its controls. It now renders once at app level, fixed to the bottom
 * of the viewport — above the phone bottom navigation (bottom-20) and
 * near the bottom on larger screens — so it can never overlap the
 * header or the map. It dismisses itself after 6 seconds.
 */
export default function ForegroundPushToast() {
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let unsub = () => {}
    let timer
    setupForegroundMessaging((payload) => {
      const n = payload.notification || {}
      const link = (payload.data && payload.data.link) || '/events'
      setToast({ title: n.title || 'New update', body: n.body || '', link })
      clearTimeout(timer)
      timer = setTimeout(() => setToast(null), 6000)
    }).then((u) => {
      unsub = u
    })
    return () => {
      clearTimeout(timer)
      unsub()
    }
  }, [])

  if (!toast) return null

  return (
    <div className="fixed bottom-20 left-1/2 z-40 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 sm:bottom-6">
      <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-ink p-3 text-left shadow-lg">
        <Link to={toast.link} onClick={() => setToast(null)} className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.body && <p className="mt-0.5 text-xs text-white/60">{toast.body}</p>}
        </Link>
        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="Dismiss"
          className="shrink-0 rounded-md p-1 text-white/60 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
