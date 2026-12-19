import { useEffect, useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import { withTimeout } from '../utils/withTimeout'
import { uploadPlaceImage, checkPhoto } from '../utils/uploadImage'
import { templateFor } from '../data/postTemplates'

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'

function Slot({ label, file, onFile }) {
  const [err, setErr] = useState('')
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (!file) {
      setPreview('')
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function pick(e) {
    const input = e.target
    const f = input.files && input.files[0] ? input.files[0] : null
    setErr('')
    if (!f) {
      onFile(null)
      return
    }
    const bad = await checkPhoto(f)
    if (bad) {
      onFile(null)
      input.value = ''
      setErr(
        bad === 'big'
          ? 'That photo is over 10 MB. Pick a smaller one.'
          : 'Your phone cannot read that photo. Take a screenshot of it and pick the screenshot instead.'
      )
      return
    }
    onFile(f)
  }

  return (
    <label className="block text-sm text-white/70">
      {label}
      {preview && (
        <img src={preview} alt="" className="mt-2 h-24 w-24 rounded-lg border border-white/10 object-cover" />
      )}
      <input type="file" accept="image/*" onChange={pick} className="mt-2 block w-full text-sm text-white/70" />
      {err && <span role="alert" className="mt-1 block text-sm text-amber-400">{err}</span>}
    </label>
  )
}

export default function PostForm({ place }) {
  const { currentUser } = useAuth()
  const uid = currentUser ? currentUser.uid : null
  const t = templateFor(place.category)

  const [open, setOpen] = useState(false)
  const [files, setFiles] = useState([null, null, null])
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [caption, setCaption] = useState('')
  const [extras, setExtras] = useState({})
  const [slotInfo, setSlotInfo] = useState([{ name: '', price: '' }, { name: '', price: '' }, { name: '', price: '' }])
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const showPrice = t.showPrice !== false

  function setFile(i, f) {
    setFiles((list) => list.map((x, idx) => (idx === i ? f : x)))
  }

  function setInfo(i, key, value) {
    setSlotInfo((list) => list.map((x, idx) => (idx === i ? { ...x, [key]: value } : x)))
  }

  function setExtra(key, value) {
    setExtras((old) => ({ ...old, [key]: value }))
  }

  function close() {
    setOpen(false)
    setFiles([null, null, null])
    setTitle('')
    setPrice('')
    setCaption('')
    setExtras({})
    setSlotInfo([{ name: '', price: '' }, { name: '', price: '' }, { name: '', price: '' }])
  }

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    const picked = files.filter(Boolean)
    const pickedInfo = files.map((f, i) => (f ? slotInfo[i] : null)).filter(Boolean)
    const name = title.trim()
    if (picked.length === 0) return setMsg('Add at least one photo.')
    if (name.length < 2) return setMsg('Add the ' + t.titleLabel.toLowerCase() + '.')
    if (showPrice && t.priceRequired && !price.trim() && !pickedInfo.some((x) => x.price.trim())) return setMsg('Add the price.')

    setSaving(true)
    try {
      const urls = []
      for (const f of picked) urls.push(await uploadPlaceImage(f))
      const data = {
        placeId: uid,
        placeName: place.name,
        placeLogo: place.logoUrl,
        lat: place.lat,
        lng: place.lng,
        images: urls,
        title: name,
        status: 'pending',
        submittedByUid: uid,
        createdAt: serverTimestamp(),
      }
      if (caption.trim()) data.caption = caption.trim()
            if (pickedInfo.some((x) => x.name.trim() || x.price.trim())) {
        data.options = pickedInfo.map((x) => ({ name: x.name.trim(), price: x.price.trim() }))
      }
      const details = {}
      t.fields.forEach((f) => {
        const v = (extras[f.key] || '').trim()
        if (v) details[f.key] = v
      })
      if (Object.keys(details).length > 0) data.details = details

      await withTimeout(addDoc(collection(db, 'placePosts'), data))
      close()
      setMsg('Sent. It will show after it is approved.')
      window.dispatchEvent(new Event('places:refresh'))
    } catch (err) {
      console.error('Post failed:', err)
      setMsg(
        err && err.message === 'timeout'
          ? 'No connection. It may still send, so check before sending again.'
          : err && err.message === 'type'
            ? 'A photo could not be read. Take a screenshot of it and use that.'
            : 'Could not send. Try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <div className="mt-3">
        {msg && <p role="status" className="mb-2 text-sm text-white/70">{msg}</p>}
        <button
          type="button"
          onClick={() => {
            setMsg('')
            setOpen(true)
          }}
          className="rounded-full bg-futa-400 px-4 py-2 text-sm font-semibold text-ink"
        >
          Add a post
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <h3 className="text-base font-semibold">{t.heading}</h3>

      {[0, 1, 2].map((i) => (
        <Slot
          key={i}
          label={i === 0 ? 'Photo 1 (required)' : 'Photo ' + (i + 1) + ' (optional)'}
          file={files[i]}
          onFile={(f) => setFile(i, f)}
        />
      ))}

      <label className="block text-sm text-white/70">
        {t.titleLabel}
        <input
          className={FIELD}
          maxLength={80}
          placeholder={t.titleHint}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      {showPrice && files.some(Boolean) && (
        <div className="space-y-2 rounded-lg border border-white/10 p-3">
          <p className="text-sm text-white/70">Different name or price for each photo? (optional)</p>
          {files.map((f, i) => f && (
            <div key={i} className="flex gap-2">
              <input className={FIELD} maxLength={40} placeholder={'Photo ' + (i + 1) + ' name'} value={slotInfo[i].name} onChange={(e) => setInfo(i, 'name', e.target.value)} />
              <input className={FIELD} maxLength={20} placeholder="Price" value={slotInfo[i].price} onChange={(e) => setInfo(i, 'price', e.target.value)} />
            </div>
          ))}
        </div>
      )}

      {showPrice && (
        <label className="block text-sm text-white/70">
          {t.priceLabel}
          <input
            className={FIELD}
            maxLength={40}
            placeholder={t.priceHint}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
      )}

      {t.fields.map((f) => (
        <label key={f.key} className="block text-sm text-white/70">
          {f.label}
          {f.options ? (
            <select
              className={FIELD}
              value={extras[f.key] || ''}
              onChange={(e) => setExtra(f.key, e.target.value)}
            >
              <option value="">Choose</option>
              {f.options.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input
              className={FIELD}
              maxLength={f.max || 100}
              value={extras[f.key] || ''}
              onChange={(e) => setExtra(f.key, e.target.value)}
            />
          )}
        </label>
      ))}

      <label className="block text-sm text-white/70">
        {t.captionLabel}
        <textarea
          className={FIELD}
          rows={3}
          maxLength={500}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
      </label>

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
          onClick={close}
          disabled={saving}
          className="rounded-full border border-white/20 px-5 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}