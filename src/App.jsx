import { lazy, Suspense } from 'react'
import PageSkeleton from './components/PageSkeleton'
import { Routes, Route, useLocation } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ForegroundPushToast from './components/ForegroundPushToast'


const Home = lazy(() => import('./pages/Home'))
const Directory = lazy(() => import('./pages/Directory'))
const Suggest = lazy(() => import('./pages/Suggest'))
const Admin = lazy(() => import('./pages/Admin'))
const Events = lazy(() => import('./pages/Events'))
const PlaceProfile = lazy(() => import('./pages/PlaceProfile'))
const PostPage = lazy(() => import('./pages/PostPage'))
const EventPage = lazy(() => import('./pages/EventPage'))
const Notifications = lazy(() => import('./pages/Notifications'))


export default function App() {
  const location = useLocation()
  const showFooter = location.pathname === '/directory' || location.pathname === '/suggest'
  return (
    <AuthProvider>
      <div className="flex h-dvh flex-col bg-ink text-white  pb-16 sm:pb-0">
        <Navbar />
        <ForegroundPushToast />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/directory" element={<Directory />} />
              <Route path="/suggest" element={<Suggest />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/events" element={<Events />} />
              <Route path="/notifications" element={<Notifications />} />
           <Route path="/b/:id" element={<PlaceProfile />} />
           <Route path="/p/:id" element={<PostPage />} />
           <Route path="/e/:id" element={<EventPage />} />
            </Routes>
          </Suspense>
          </ErrorBoundary>
              {showFooter && <Footer />}
        </div>
      </div>
    </AuthProvider>
  )
}


