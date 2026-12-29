import { useEffect, useState } from 'react'
import {
  Map as MapIcon,
  List,
  PlusCircle,
  LogIn,
  LogOut,
  ShieldCheck,
  Newspaper,
  Menu as MenuIcon,
  X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthModal from './AuthModal'
import AnchorLogo from './AnchorLogo'
import NotificationBell from './NotificationBell'

const links = [
  { label: 'Map', to: '/#map', icon: MapIcon, isActive: (p) => p === '/' },
  { label: 'Directory', to: '/directory', icon: List, isActive: (p) => p.startsWith('/directory') },
  { label: 'Suggest', to: '/suggest', icon: PlusCircle, isActive: (p) => p.startsWith('/suggest') },
  { label: 'Feed', to: '/events', icon: Newspaper, isActive: (p) => p.startsWith('/events') },
]

const ADMIN_UID = import.meta.env.VITE_ADMIN_UID
const adminLink = {
  label: 'Admin',
  to: '/admin',
  icon: ShieldCheck,
  isActive: (p) => p.startsWith('/admin'),
}
export default function Navbar() {
  const { currentUser, loading, logOut } = useAuth()
  const [showAuth, setShowAuth] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const isAdmin = Boolean(ADMIN_UID) && currentUser?.uid === ADMIN_UID
  // On a business page the cover is the first thing on screen, like an
  // X profile — no app header above it. The bottom navigation stays.
  const isPlacePage = pathname.startsWith('/b/')
  const navLinks = isAdmin ? [...links, adminLink] : links

  const barLinks = links.filter((l) => l.label === 'Map' || l.label === 'Feed')
  const menuLinks = navLinks.filter((l) => l.label !== 'Map' && l.label !== 'Feed')
  const menuActive = menuLinks.some((l) => l.isActive(pathname))

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const firstName =
    currentUser?.displayName?.split(' ')[0] || currentUser?.email

  useEffect(() => {
    if (loading || currentUser) return
    const alreadyPrompted = localStorage.getItem('futa-nav-auth-prompted')
    if (!alreadyPrompted) {
      setShowAuth(true)
      localStorage.setItem('futa-nav-auth-prompted', 'true')
    }
  }, [loading, currentUser])

  return (
    <>
      {/* Top bar: logo on every screen, full links on larger screens.
          Hidden on business pages so the cover is first, like X. */}
      {!isPlacePage && (
      <header className="sticky top-0 z-10 border-b border-white/10 bg-ink/90 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <AnchorLogo size={26} className="text-futa-400" />
            <span className="font-medium">FUTA Nav</span>
          </div>

          <div className="flex items-center gap-1">
            <NotificationBell />

            {/* Phones: just show who is signed in. Navigation is at the bottom. */}
            {currentUser && (
              <span className="max-w-[10rem] truncate text-xs text-futa-400 sm:hidden">
                {firstName}
              </span>
            )}

            {/* Larger screens: the same links as before */}
            <ul className="hidden items-center gap-6 text-sm text-white/70 sm:flex">
            {navLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
            {currentUser ? (
              <li className="flex items-center gap-3">
                <span className="text-futa-400">{firstName}</span>
                <button type="button" onClick={logOut} className="text-white/50 hover:text-white">
                  Sign out
                </button>
              </li>
            ) : (
              <li>
                <button
                  type="button"
                  onClick={() => setShowAuth(true)}
                  className="rounded-lg bg-futa-400/20 px-3 py-1.5 text-futa-400"
                >
                  Sign in
                </button>
              </li>
            )}
          </ul>
          </div>
        </nav>
      </header>
      )}

      {/* Phones only: bottom icon navigation.
          It sits OUTSIDE the header on purpose. The header uses backdrop-blur,
          which would stop a fixed element inside it from sticking to the bottom. */}
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-ink/95 backdrop-blur sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: 'repeat(' + 3 + ', minmax(0, 1fr))' }}>
          {barLinks.map(({ label, to, icon: Icon, isActive }) => {
            const active = isActive(pathname)

            return (
              <li key={label}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-1 py-2.5 text-[11px] transition ${
                    active ? 'text-futa-400' : 'text-white/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </Link>
              </li>
            )
          })}

            <li>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className={'flex w-full flex-col items-center gap-1 py-2.5 text-[11px] transition ' + (menuOpen || menuActive ? 'text-futa-400' : 'text-white/60 hover:text-white')}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
              Menu
            </button>
          </li>
        </ul>
      </nav>

      {menuOpen && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-10 cursor-default sm:hidden"
          />
          <div
            role="menu"
            className="fixed right-3 z-20 w-56 overflow-hidden rounded-xl border border-white/10 bg-ink/95 text-sm shadow-lg backdrop-blur sm:hidden"
            style={{ bottom: 'calc(env(safe-area-inset-bottom) + 3.75rem)' }}
          >
            {menuLinks.map(({ label, to, icon: Icon, isActive }) => (
              <Link
                key={label}
                to={to}
                role="menuitem"
                className={'flex items-center gap-3 px-4 py-3 transition ' + (isActive(pathname) ? 'text-futa-400' : 'text-white/80 hover:text-white')}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            ))}
            <div className="border-t border-white/10" />
            {currentUser ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => { setMenuOpen(false); logOut() }}
                className="flex w-full items-center gap-3 px-4 py-3 text-white/80 transition hover:text-white"
              >
                <LogOut className="h-5 w-5" />
                Sign out
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => { setMenuOpen(false); setShowAuth(true) }}
                className="flex w-full items-center gap-3 px-4 py-3 text-futa-400 transition"
              >
                <LogIn className="h-5 w-5" />
                Sign in
              </button>
            )}
          </div>
        </>
      )}

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </>
  )
}
