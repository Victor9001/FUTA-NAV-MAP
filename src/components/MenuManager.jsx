import { useCallback, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import { uploadPlaceImage, checkPhoto } from '../utils/uploadImage'
import { menuTitle, menuNeedsPrice } from '../data/postTemplates'
import { formatPrice } from '../utils/price'

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'
const MAX_ITEMS = 40

export default function MenuManager({ placeId, category, canAdd }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [desc, setDesc] = useState('')
  const [file, setFile] = useState(null)
  const [fileKey, setFileKey] = useState(0)
  const [photoMsg, setPhotoMsg] = useState('')
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const title = menuTitle(category)
  const needPrice = menuNeedsPrice(category)

  const load = useCallback(async () => {
    try {
      const snap = await withTimeout(
        getDocs(
          query(collection(db, 'places', placeId, 'menu'), orderBy('createdAt', 'asc'), limit(60))
        )
      )
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error('Menu load failed:', err)
      setMsg('Could not load. Try again.')
      setItems([])
    }
  }, [placeId])

  function toggle() {
    const next = !open
    setOpen(next)
    if (next && items === null) load()
  }

  async function pickPhoto(e) {
    const input = e.target
    const f = input.files && input.files[0] ? input.files[0] : null
    setPhotoMsg('')
    if (!f) {
      setFile(null)
      return
    }
    const bad = await checkPhoto(f)
    if (bad) {
      setFile(null)
      input.value = ''
      setPhotoMsg(
        bad === 'big'
          ? 'That photo is over 10 MB. Pick a smaller one.'
          : 'Your phone cannot read that photo. Take a screenshot of it and pick the screenshot instead.'
      )
      return
    }
    setFile(f)
  }

  async function add(e) {
    e.preventDefault()
    setMsg('')
    const n = name.trim()
    if (n.length < 2) return setMsg('Add a name.')
    if (needPrice && !price.trim()) return setMsg('Add the price.')
    if (items && items.length >= MAX_ITEMS) return setMsg('You can list up to 40 items.')

    setSaving(true)
    try {
      const data = { name: n, createdAt: serverTimestamp() }
      if (price.trim()) data.price = price.trim()
      if (desc.trim()) data.description = desc.trim()
      if (file) data.imageUrl = await uploadPlaceImage(file)
      await withTimeout(addDoc(collection(db, 'places', placeId, 'menu'), data))
      setName('')
      setPrice('')
      setDesc('')
      setFile(null)
      setFileKey((k) => k + 1)
      await load()
    } catch (err) {
      console.error('Menu add failed:', err)
      setMsg(
        err && err.message === 'timeout'
          ? 'No connection. It may still have saved, so check the list.'
          : err && err.message === 'type'
            ? 'The photo could not be read. Take a screenshot of it and use that.'
            : 'Could not add. Try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this item?')) return
    setMsg('')
    try {
      await withTimeout(deleteDoc(doc(db, 'places', placeId, 'menu', id)))
      await load()
    } catch (err) {
      console.error('Menu delete failed:', err)
      setMsg('Could not delete. Try again.')
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={toggle}
        className="rounded-full border border-white/20 px-4 py-2 text-sm"
      >
        {open ? 'Hide ' : canAdd ? 'Manage ' : 'Show '}
        {title.toLowerCase()}
      </button>

      {open && (
        <div className="mt-3">
          {items === null && <p className="text-sm text-white/50">Loading...</p>}
          {items && items.length === 0 && <p className="text-sm text-white/50">Nothing listed yet.</p>}

          {items && items.length > 0 && (
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 py-2">
                  {it.imageUrl && (
                    <img src={it.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{it.name}</p>
                    {it.price && <p className="text-xs text-futa-400">{formatPrice(it.price)}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(it.id)}
                    className="text-sm text-red-400 underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}

          {canAdd && (
            <form onSubmit={add} className="mt-4 space-y-3">
              <label className="block text-sm text-white/70">
                Name
                <input
                  className={FIELD}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="block text-sm text-white/70">
                {needPrice ? 'Price' : 'Price (optional)'}
                <input
                  className={FIELD}
                  maxLength={30}
                  placeholder="For example: N2,500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
              <label className="block text-sm text-white/70">
                Short description (optional)
                <input
                  className={FIELD}
                  maxLength={150}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
              </label>
              <label className="block text-sm text-white/70">
                Photo (optional)
                <input
                  key={fileKey}
                  type="file"
                  accept="image/*"
                  onChange={pickPhoto}
                  className="mt-2 block w-full text-sm text-white/70"
                />
                {photoMsg && (
                  <span role="alert" className="mt-1 block text-sm text-amber-400">{photoMsg}</span>
                )}
              </label>
              {msg && <p role="status" className="text-sm text-amber-400">{msg}</p>}
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-futa-400 px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
              >
                {saving ? 'Adding...' : 'Add to list'}
              </button>
            </form>
          )}
          {!canAdd && msg && <p role="status" className="mt-2 text-sm text-amber-400">{msg}</p>}
        </div>
      )}
    </div>
  )
}