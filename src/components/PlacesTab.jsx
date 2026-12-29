import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import { withTimeout } from '../utils/withTimeout'
import { uploadPlaceImage } from '../utils/uploadImage'
import { ACCOUNT_NAME, kindLabel } from '../data/account'
import PhotoField from './PhotoField'
import PageAccountForm from './PageAccountForm'
import PlacesFeed from './PlacesFeed'
import PostForm from './PostForm'
import MenuManager from './MenuManager'
import PlacesSearch from './PlacesSearch'

const MapPicker = lazy(() => import('./MapPicker'))

const BOX = { latMin: 7.2, latMax: 7.4, lngMin: 5.05, lngMax: 5.25 }

const EMPTY = {
  name: '',
  tagline: '',
  story: '',
  hours: '',
  whatsapp: '',
  locationNote: '',
}

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'

const STATUS_TEXT = {
  pending: 'Waiting for approval',
  approved: 'Live',
  rejected: 'Not approved. Change your details and send again.',
}

const POST_STATUS_TEXT = {
  pending: 'Waiting for approval',
  approved: 'Live',
  rejected: 'Not approved',
}

function normalizePhone(raw) {
  const d = String(raw || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.length === 13 && d.indexOf('234') === 0) return d
  if (d.length === 11 && d[0] === '0') return '234' + d.slice(1)
  if (d.length === 10) return '234' + d
  return null
}

export default function PlacesTab() {
  const { currentUser, loading: authLoading } = useAuth()
  const uid = currentUser ? currentUser.uid : null

  const [place, setPlace] = useState(null)
  const [account, setAccount] = useState(null)
  const [status, setStatus] = useState('loading')
  const [showForm, setShowForm] = useState(false)
  const [showAccount, setShowAccount] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [pin, setPin] = useState(null)
  const [pickerKey, setPickerKey] = useState(0)
  const [logoFile, setLogoFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const [searching, setSearching] = useState(false)
  const [showPost, setShowPost] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [view, setView] = useState('feed')
  const [myPosts, setMyPosts] = useState([])
  const [editingPost, setEditingPost] = useState(null)

  const load = useCallback(async () => {
    if (!uid) {
      setPlace(null)
      setAccount(null)
      setStatus('ready')
      return
    }
    setStatus('loading')
    try {
      const snap = await withTimeout(
        getDocs(query(collection(db, 'places'), where('submittedByUid', '==', uid), limit(1)))
      )
      const d = snap.docs[0]
      setPlace(d ? { id: d.id, ...d.data() } : null)
      const acc = await withTimeout(getDoc(doc(db, 'pageAccounts', uid)))
      setAccount(acc.exists() ? acc.data() : null)
      setStatus('ready')
    } catch (err) {
      console.error('Place load failed:', err)
      setStatus('error')
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading) load()
  }, [authLoading, load])

  // The owner's own posts, live or not, newest first — the list they
  // pick from when they want to edit one. Sorted here instead of in
  // the query so no extra Firestore index is needed.
  const loadMyPosts = useCallback(async () => {
    if (!uid) {
      setMyPosts([])
      return
    }
    try {
      const snap = await withTimeout(
        getDocs(query(collection(db, 'placePosts'), where('placeId', '==', uid), limit(20)))
      )
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      items.sort((a, b) => {
        const ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0
        const tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0
        return tb - ta
      })
      setMyPosts(items)
    } catch (err) {
      console.error('My posts load failed:', err)
    }
  }, [uid])

  useEffect(() => {
    if (!authLoading && status === 'ready' && place) loadMyPosts()
  }, [authLoading, status, place, loadMyPosts])

  function editDone(message) {
    setEditingPost(null)
    if (message) setMsg(message)
    loadMyPosts()
  }

  function set(key) {
    return (e) => setForm({ ...form, [key]: e.target.value })
  }

  function openForm() {
    setMsg('')
    if (place) {
      setForm({
        name: place.name || '',
        tagline: place.tagline || '',
        story: place.story || '',
        hours: place.hours || '',
        whatsapp: place.whatsapp ? '0' + place.whatsapp.slice(3) : '',
        locationNote: place.locationNote || '',
      })
      setPin({ lat: place.lat, lng: place.lng })
    } else {
      setForm(EMPTY)
      setPin(null)
    }
    setLogoFile(null)
    setCoverFile(null)
    setPickerKey((k) => k + 1)
    setShowForm(true)
  }

  function startEdit() {
    setMsg('')
    if (!account) {
      setShowAccount(true)
      return
    }
    openForm()
  }

  function closeForm() {
    setMsg('')
    setShowForm(false)
  }

  async function accountDone() {
    setShowAccount(false)
    await load()
    setMsg(
      place
        ? 'Your ' + ACCOUNT_NAME + ' is ready. Tap the button again to continue.'
        : 'Your ' + ACCOUNT_NAME + ' is ready.'
    )
  }

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    if (!account) return setMsg('Create a ' + ACCOUNT_NAME + ' first.')
    const name = form.name.trim()
    const note = form.locationNote.trim()
    const phone = normalizePhone(form.whatsapp)

    if (name.length < 3) return setMsg('Add a name of at least 3 characters.')
    if (!logoFile && !(place && place.logoUrl)) return setMsg('Add a profile picture.')
    if (phone === '') return setMsg('Add the WhatsApp number we can reach you on, for example 08012345678.')
    if (phone === null) return setMsg('Enter a Nigerian number, for example 08012345678.')
    if (!pin) return setMsg('Tap the map to drop a pin on your place.')
    if (pin.lat < BOX.latMin || pin.lat > BOX.latMax || pin.lng < BOX.lngMin || pin.lng > BOX.lngMax) {
      return setMsg('The pin must be in the Akure area.')
    }
    if (note.length < 3) return setMsg('Describe where it is, for example: opposite the main gate.')
    if (
      place &&
      place.status === 'approved' &&
      !window.confirm('Saving sends your Page back for approval and hides it until then. Continue?')
    ) {
      return
    }

    setSaving(true)
    try {
      const logoUrl = logoFile ? await uploadPlaceImage(logoFile) : place.logoUrl
      const coverUrl = coverFile
        ? await uploadPlaceImage(coverFile)
        : (place && place.coverUrl) || ''

      const data = {
        name: name,
        category: account.kind,
        logoUrl: logoUrl,
        whatsapp: phone,
        lat: pin.lat,
        lng: pin.lng,
        locationNote: note,
        status: 'pending',
        submittedByUid: uid,
        createdAt: place ? place.createdAt : serverTimestamp(),
      }
      if (coverUrl) data.coverUrl = coverUrl
      if (form.tagline.trim()) data.tagline = form.tagline.trim()
      if (form.story.trim()) data.story = form.story.trim()
      if (form.hours.trim()) data.hours = form.hours.trim()

      await withTimeout(setDoc(doc(db, 'places', uid), data))
      setShowForm(false)
      setMsg('Sent. We may call your WhatsApp number to confirm it is yours. It will show once approved.')
      await load()
    } catch (err) {
      console.error('Place save failed:', err)
      setMsg(
        err && err.message === 'timeout'
          ? 'No connection. It may still send, so check before sending again.'
          : err && err.message === 'big'
            ? 'A photo is over 10 MB. Pick a smaller one.'
            : err && err.message === 'type'
              ? 'A photo could not be read. Take a screenshot of it and use that.'
              : 'Could not send. Try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const ready = !authLoading && status === 'ready'
  const idle = !showForm && !showAccount

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-xl font-semibold">Discover Akure</h1>
      <p className="mt-1 text-sm text-white/60">
        Churches, mosques, restaurants, hotels and more.
      </p>

            {ready && idle && uid && (place || account) && (
        <div className="mt-5 flex border-b border-white/10">
          {[['feed', 'Discover'], ['mine', 'My Page']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              className={'flex-1 border-b-2 py-2 text-sm font-medium ' + (view === k ? 'border-futa-400 text-white' : 'border-transparent text-white/50')}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {msg && idle && (
        <p role="status" className="mt-4 text-sm text-white/70">{msg}</p>
      )}

      {idle && view === 'feed' && <PlacesSearch onActive={setSearching} />}

      {(authLoading || status === 'loading') && (
        <div role="status" aria-label="Loading" className="mt-10 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-futa-400" />
        </div>
      )}

      {!authLoading && status === 'error' && (
        <p className="mt-6 text-sm text-red-400">Could not load. Try again in a moment.</p>
      )}

      {ready && uid && !place && account && idle && view === 'mine' && (
        <section className="mt-6 rounded-xl border border-white/10 p-4">
          <p className="font-semibold">Your {ACCOUNT_NAME} is ready</p>
          <p className="mt-1 text-sm text-white/60">
            Set up your {kindLabel(account.kind).toLowerCase()} Page. We review it before it goes live.
          </p>
          <button
            type="button"
            onClick={openForm}
            className="mt-3 rounded-full bg-futa-400 px-5 py-2 text-sm font-semibold text-ink"
          >
            Set up your Page
          </button>
        </section>
      )}

      {ready && uid && place && idle && view === 'mine' && (
        <section className="mt-6 rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3">
            <img
              src={place.logoUrl}
              alt=""
              className="h-12 w-12 rounded-full border border-white/10 object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-semibold">{place.name}</p>
              <p className="text-xs text-white/50">{STATUS_TEXT[place.status] || place.status}</p>
            </div>
          </div>
          {place.status === 'approved' && (
            <>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPost((v) => !v)}
                  className="rounded-full bg-futa-400 px-4 py-2 text-sm font-semibold text-ink"
                >
                  {showPost ? 'Close' : 'Add post'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMenu((v) => !v)}
                  className="rounded-full border border-white/20 px-4 py-2 text-sm"
                >
                  {showMenu ? 'Hide menu' : 'Manage menu'}
                </button>
              </div>
              {showPost && <PostForm place={place} />}
              {showMenu && <MenuManager placeId={place.id} category={place.category} canAdd />}
            </>
          )}
          {myPosts.length > 0 && (
            <div className="mt-6">
              <h3 className="text-base font-semibold">Your posts</h3>
              <p className="mt-1 text-xs text-white/40">
                Tap Edit on any post to change it, even one that is already live. A live post goes back for approval after you save it.
              </p>
              <ul className="mt-3 space-y-3">
                {myPosts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl border border-white/10 p-3">
                    {p.images && p.images[0] && (
                      <img src={p.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.title || 'Untitled post'}</p>
                      <p className="text-xs text-white/50">{POST_STATUS_TEXT[p.status] || p.status}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPost(false)
                        setEditingPost(p)
                      }}
                      className="shrink-0 rounded-full border border-white/20 px-4 py-1.5 text-sm"
                    >
                      Edit
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {editingPost && (
            <PostForm place={place} post={editingPost} onDone={editDone} />
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={'/b/' + place.id}
              className="rounded-full bg-futa-400 px-4 py-2 text-sm font-semibold text-ink"
            >
              View your Page
            </Link>
            <button
              type="button"
              onClick={startEdit}
              className="rounded-full border border-white/20 px-4 py-2 text-sm"
            >
              Change name, number or pin
            </button>
          </div>
          <p className="mt-3 text-xs text-white/40">
            Edit your bio, photos, hours and story with Edit profile on your Page.
          </p>
        </section>
      )}

      {idle && view === 'feed' && !searching && <PlacesFeed />}
    

      {ready && idle && (
        <div className="mt-12 border-t border-white/10 pt-4 text-xs text-white/40">
          {!uid && (
            <p>
              Run a shop, restaurant, hotel, church or mosque? Sign in to create a {ACCOUNT_NAME}.
            </p>
          )}
          {uid && !account && !place && (
            <p>
              Run a shop, restaurant, hotel, church or mosque?{' '}
              <button type="button" onClick={() => setShowAccount(true)} className="underline">
                Create a {ACCOUNT_NAME}
              </button>
            </p>
          )}
        </div>
      )}

      {showAccount && uid && (
        <PageAccountForm
          uid={uid}
          defaultKind={place ? place.category : ''}
          onDone={accountDone}
          onCancel={() => setShowAccount(false)}
        />
      )}

      {showForm && uid && account && (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <h2 className="text-base font-semibold">
            {place ? 'Change your details' : 'Set up your Page'}
          </h2>
          <p className="text-sm text-white/60">Type: {kindLabel(account.kind)}</p>

          <label className="block text-sm text-white/70">
            Business or place name
            <input
              className={FIELD}
              maxLength={80}
              value={form.name}
              onChange={set('name')}
            />
          </label>

          <PhotoField
            label="Profile picture (required)"
            hint="Your logo or a clear photo. It shows next to your name."
            file={logoFile}
            existing={place ? place.logoUrl : ''}
            onFile={setLogoFile}
            round
          />

          <PhotoField
            label="Cover photo (optional)"
            file={coverFile}
            existing={place ? place.coverUrl : ''}
            onFile={setCoverFile}
          />

          <label className="block text-sm text-white/70">
            Bio (optional)
            <input
              className={FIELD}
              maxLength={120}
              value={form.tagline}
              onChange={set('tagline')}
            />
          </label>

          <label className="block text-sm text-white/70">
            Your story (optional)
            <textarea
              className={FIELD}
              rows={5}
              maxLength={1000}
              value={form.story}
              onChange={set('story')}
            />
          </label>

          <label className="block text-sm text-white/70">
            Opening hours or service times (optional)
            <input
              className={FIELD}
              maxLength={200}
              value={form.hours}
              onChange={set('hours')}
            />
          </label>

          <label className="block text-sm text-white/70">
            WhatsApp number
            <input
              className={FIELD}
              inputMode="tel"
              placeholder="08012345678"
              value={form.whatsapp}
              onChange={set('whatsapp')}
            />
            <span className="mt-1 block text-xs text-white/40">
              Visitors chat with you here. We may call it to confirm the place is yours.
            </span>
          </label>

          <div>
            <p className="text-sm text-white/70">Where is it?</p>
            <p className="mt-1 text-xs text-white/40">
              Tap the map to drop a pin on your place.
            </p>
            <div className="mt-2">
              <Suspense fallback={null}>
                <MapPicker key={pickerKey} value={pin} onChange={setPin} />
              </Suspense>
            </div>
          </div>

          <label className="block text-sm text-white/70">
            Describe the spot
            <input
              className={FIELD}
              maxLength={200}
              placeholder="Opposite the main gate"
              value={form.locationNote}
              onChange={set('locationNote')}
            />
          </label>

          <p className="text-xs text-white/40">
            After you are approved you can add your menu, prices and posts.
          </p>

          {msg && <p role="status" className="text-sm text-amber-400">{msg}</p>}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-futa-400 px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
            >
              {saving ? 'Sending...' : 'Send for approval'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="rounded-full border border-white/20 px-5 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}