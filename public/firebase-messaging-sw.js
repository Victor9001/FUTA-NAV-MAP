/* Firebase Cloud Messaging service worker (background push).
 *
 * Registered from src/utils/pushNotifications.js under the narrow scope
 * /firebase-cloud-messaging-push-scope, so it does not take over the root
 * scope from the PWA service worker (vite-plugin-pwa).
 *
 * This file uses the Firebase compat SDKs because service workers cannot
 * use ES modules here. The config below is the public web-app config
 * (same values as src/firebase.js) — it is not a secret.
 */
importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: 'AIzaSyAvMP0JAQpzyVkHkIETVjPMkR1F-v5kCDQ',
  authDomain: 'futa-nav.firebaseapp.com',
  projectId: 'futa-nav',
  storageBucket: 'futa-nav.firebasestorage.app',
  messagingSenderId: '836529973955',
  appId: '1:836529973955:web:84e1161cf8d7902b4dd076',
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {}
  const data = payload.data || {}
  const title = notification.title || 'FUTA Nav'
  const options = {
    body: notification.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { link: data.link || '/events' },
  }
  return self.registration.showNotification(title, options)
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const link = (event.notification.data && event.notification.data.link) || '/events'
  const url = new URL(link, self.location.origin).href
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        const existing = clients.find((c) => c.url === url)
        if (existing) return existing.focus()
        return self.clients.openWindow(url)
      })
  )
})
