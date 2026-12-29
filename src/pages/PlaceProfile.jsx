import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Calendar, Clock, MapPin } from 'lucide-react'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import PostCard from '../components/PostCard'
import PostForm from '../components/PostForm'
import ProfileMenu from '../components/ProfileMenu'
import ShareButton from '../components/ShareButton'
import ProfileEditor from '../components/ProfileEditor'
import { useAuth } from '../context/AuthContext'
import { menuTitle } from '../data/postTemplates'

const CAT = {
  church: 'Church',
  mosque: 'Mosque',
  restaurant: 'Restaurant',
  hotel: 'Hotel',
  resort: 'Resort',
  shop: 'Shop',
  other: 'Place',
}

function ms(ts) {
  try {
    return ts.toMillis()
  } catch (e) {
    return 0
  }
}

function joined(ts) {
  try {
    return ts.toDate().toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
  } catch (e) {
    return ''
  }
}

function Banner({ url }) {
  // The cover fills the whole banner frame, the way it was before.
  if (url) return <img src={url} alt="" className="h-full w-full object-cover" />
  return (
    <svg aria-hidden="true" className="h-full w-full text-futa-400/30">
      <defs>
        <pattern id="adire-banner" width="24" height="12" patternUnits="userSpaceOnUse">
          <path
            d="M0 6 L6 0 L12 6 L6 12 Z M12 6 L18 0 L24 6 L18 12 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#adire-banner)" />
    </svg>
  )
}

export default function PlaceProfile() {
  const { id } = useParams()
  const [place, setPlace] = useState(null)
  const [posts, setPosts] = useState([])
  const [items, setItems] = useState([])
  const [tab, setTab] = useState('posts')
  const [status, setStatus] = useState('loading')
const [editing, setEditing] = useState(false)
const [editingPost, setEditingPost] = useState(null)
const [msg, setMsg] = useState('')
const { currentUser } = useAuth()

  useEffect(() => {
    let alive = true
    async function run() {
      setStatus('loading')
      setPosts([])
      setItems([])
      setTab('posts')
      try {
        const snap = await withTimeout(getDoc(doc(db, 'places', id)))
        if (!alive) return
        if (!snap.exists()) {
          setStatus('missing')
          return
        }
        setPlace({ id: snap.id, ...snap.data() })
        setStatus('ready')
        try {
          const ps = await withTimeout(
            getDocs(
              query(
                collection(db, 'placePosts'),
                where('placeId', '==', id),
                where('status', '==', 'approved'),
                limit(50)
              )
            )
          )
          if (!alive) return
          const list = ps.docs.map((d) => ({ id: d.id, ...d.data() }))
          list.sort((a, b) => ms(b.createdAt) - ms(a.createdAt))
          setPosts(list)
        } catch (err) {
          console.error('Place posts load failed:', err)
        }
        try {
          const mn = await withTimeout(
            getDocs(
              query(collection(db, 'places', id, 'menu'), orderBy('createdAt', 'asc'), limit(60))
            )
          )
          if (!alive) return
          const menuItems = mn.docs.map((d) => ({ id: d.id, ...d.data() }))
          setItems(menuItems)
          // The showcase (menu / rooms / products / services) is the
          // first thing a visitor sees when the business has one —
          // the posts feed stays as its own tab for promos and news.
          if (menuItems.length > 0) setTab((prev) => (prev === 'posts' ? 'menu' : prev))
        } catch (err) {
          console.error('Menu load failed:', err)
        }
      } catch (err) {
        if (!alive) return
        console.error('Place load failed:', err)
        setStatus(err && err.code === 'permission-denied' ? 'missing' : 'error')
      }
    }
    run()
    return () => {
      alive = false
    }
  }, [id])

  const back = (
    <div className="px-6 pt-4">
      <Link to="/events?tab=places" className="inline-flex items-center gap-1 text-sm text-white/60">
        <ArrowLeft className="h-4 w-4" /> Discover
      </Link>
    </div>
  )

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-2xl">
        {back}
        <div role="status" aria-label="Loading" className="mt-16 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      </div>
    )
  }

  if (status === 'missing' || status === 'error' || !place) {
    return (
      <div className="mx-auto max-w-2xl">
        {back}
        <p className="mt-10 px-6 text-sm text-white/70">
          {status === 'error'
            ? 'Could not load this place. Try again in a moment.'
            : 'This place is not available.'}
        </p>
      </div>
    )
  }

  const approved = place.status === 'approved'
const isOwner = Boolean(currentUser) && currentUser.uid === place.id
  const since = joined(place.createdAt)
  const waText = encodeURIComponent('Hello ' + place.name + ', I found you on FUTA Nav.')
  // The showcase tab comes first when the business has anything
  // listed, so visitors see what it offers before the recent posts.
  // With nothing listed there is no showcase tab and Posts stays first.
  const tabs = []
  if (items.length > 0) tabs.push(['menu', menuTitle(place.category)])
  tabs.push(['posts', 'Posts'])
  tabs.push(['about', 'About'])

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-futa-400/20 to-black sm:h-48">
        <Banner url={place.coverUrl} />
        <Link
          to="/events?tab=places"
          aria-label="Back to Discover"
          className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
      </div>

      <div className="px-6">
        <img
          src={place.logoUrl}
          alt=""
          className="relative z-10 -mt-16 h-32 w-32 rounded-full border-4 border-black bg-black object-cover"
        />
      </div>

      <div className="px-6">
        <h1 className="mt-3 flex items-center gap-1.5 text-2xl font-extrabold">
          <span className="min-w-0">{place.name}</span>
          {approved && (
            <BadgeCheck aria-label="Approved by FUTA Nav" className="h-5 w-5 shrink-0 text-futa-400" />
          )}
        </h1>
        <p className="text-sm text-white/50">{CAT[place.category] || 'Place'}</p>

        {place.tagline && <p className="mt-3 text-[15px] leading-relaxed text-white/90">{place.tagline}</p>}

        {!approved && (
          <p role="status" className="mt-4 rounded-lg border border-amber-400/40 px-3 py-2 text-sm text-amber-400">
            Only you can see this page until it is approved.
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/50">
          <Link
            to={'/?lat=' + place.lat + '&lng=' + place.lng}
            className="inline-flex items-center gap-1 hover:text-white"
          >
            <MapPin className="h-4 w-4 shrink-0" />
            {place.locationNote}
          </Link>
          {place.hours && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 shrink-0" />
              {place.hours}
            </span>
          )}
          {since && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-4 w-4 shrink-0" />
              Joined {since}
            </span>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          {approved && (
            <ShareButton
              label="Share"
              path={'/b/' + place.id}
              title={place.name}
              text={place.name + ' on FUTA Nav'}
            />
          )}
          {isOwner ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex-1 rounded-full border border-white/30 py-2.5 text-center text-sm font-semibold"
            >
              Edit profile
            </button>
          ) : (
            place.whatsapp && (
              <a
                href={'https://wa.me/' + place.whatsapp + '?text=' + waText}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-full bg-futa-400 py-2.5 text-center text-sm font-semibold text-ink"
              >
                Chat on WhatsApp
              </a>
            )
          )}
        </div>
      </div>

      {editing && (
        <ProfileEditor
          place={place}
          onClose={() => setEditing(false)}
          onSaved={(next) => {
            setPlace(next)
            setEditing(false)
          }}
        />
      )}

      <div role="tablist" className="mt-5 flex gap-1 rounded-full bg-white/5 p-1">
        {tabs.map((t) => (
          <button
            key={t[0]}
            type="button"
            role="tab"
            aria-selected={tab === t[0]}
            onClick={() => setTab(t[0])}
            className={
              'flex-1 rounded-full py-2.5 text-center text-sm font-semibold transition ' +
              (tab === t[0] ? 'bg-futa-400 text-ink' : 'text-white/60')
            }
          >
            {t[1]}
          </button>
        ))}
      </div>

      <div className="px-6">
        {tab === 'posts' && (
          <div className="pt-2">
            {msg && (
              <p role="status" className="py-2 text-sm text-white/70">{msg}</p>
            )}
            {editingPost && (
              <div className="pt-2">
                <PostForm
                  place={place}
                  post={editingPost}
                  onDone={(message) => {
                    const edited = editingPost
                    setEditingPost(null)
                    setPosts((list) => list.filter((p) => p.id !== edited.id))
                    setMsg(message || 'Saved. Your post is waiting for approval again.')
                  }}
                />
              </div>
            )}
            {posts.length === 0 && !editingPost && <p className="py-6 text-sm text-white/50">No posts yet.</p>}
            {posts.map((p) => (
              <div key={p.id} className="pt-4">
                <PostCard post={p} hideHeader>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setMsg('')
                        setEditingPost(p)
                      }}
                      className="mt-3 rounded-full border border-white/20 px-4 py-1.5 text-sm"
                    >
                      Edit
                    </button>
                  )}
                </PostCard>
              </div>
            ))}
          </div>
        )}

        {tab === 'menu' && (
          <ProfileMenu
            items={items}
            category={place.category}
            whatsapp={isOwner ? undefined : place.whatsapp}
            businessName={place.name}
          />
        )}

        {tab === 'about' && (
          <div className="space-y-5 py-5">
            {place.story ? (
              <section>
                <h2 className="text-base font-semibold">Our story</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/70">{place.story}</p>
              </section>
            ) : (
              <p className="text-sm text-white/50">No story yet.</p>
            )}

            <ul className="divide-y divide-white/10 rounded-xl border border-white/10">
              {place.hours && (
                <li className="flex gap-3 p-4">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-futa-400" />
                  <div className="min-w-0">
                    <p className="text-xs text-white/40">Hours</p>
                    <p className="text-sm text-white/80">{place.hours}</p>
                  </div>
                </li>
              )}
              <li className="flex gap-3 p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-futa-400" />
                <div className="min-w-0">
                  <p className="text-xs text-white/40">Find us</p>
                  <p className="text-sm text-white/80">{place.locationNote}</p>
                  <Link
                    to={'/?lat=' + place.lat + '&lng=' + place.lng}
                    className="mt-1 inline-block text-sm text-futa-400 underline"
                  >
                    Get directions
                  </Link>
                </div>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}