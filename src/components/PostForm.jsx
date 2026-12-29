import { useEffect, useState } from 'react'
import { addDoc, collection, deleteField, doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { useAuth } from '../context/AuthContext'
import { withTimeout } from '../utils/withTimeout'
import { uploadPlaceImage, checkPhoto } from '../utils/uploadImage'
import { templateFor } from '../data/postTemplates'

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'

function pad3(list) {
  const arr = Array.isArray(list) ? list.slice(0, 3) : []
  while (arr.length < 3) arr.push(null)
  return arr
}

function padInfo(list) {
  const arr = Array.isArray(list)
    ? list.slice(0, 3).map((x) => ({ name: x?.name || '', price: x?.price || '' }))
    : []
  while (arr.length < 3) arr.push({ name: '', price: '' })
  return arr
}

function Slot({ label, file, existing, onFile, onRemove }) {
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

  const shown = preview || existing || ''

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
      {shown && (
        <img src={shown} alt="" className="mt-2 h-24 w-24 rounded-lg border border-white/10 object-cover" />
      )}
      <input type="file" accept="image/*" onChange={pick} className="mt-2 block w-full text-sm text-white/70" />
      {(file || existing) && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            onRemove()
          }}
          className="mt-1 text-xs text-red-400 underline"
        >
          Remove this photo
        </button>
      )}
      {err && <span role="alert" className="mt-1 block text-sm text-amber-400">{err}</span>}
    </label>
  )
}

export default function PostForm({ place, post, onDone }) {
  const { currentUser } = useAuth()
  const uid = currentUser ? currentUser.uid : null
  const t = templateFor(place.category)
  const editing = Boolean(post)

  const [open, setOpen] = useState(editing)
  const [files, setFiles] = useState([null, null, null])
  const [existing, setExisting] = useState(() => (editing ? pad3(post.images) : [null, null, null]))
  const [title, setTitle] = useState(editing ? post.title || '' : '')
  const [price, setPrice] = useState(editing && post.price != null ? String(post.price) : '')
  const [caption, setCaption] = useState(editing ? post.caption || '' : '')
  const [extras, setExtras] = useState(editing && post.details ? { ...post.details } : {})
  const [slotInfo, setSlotInfo] = useState(() => (editing ? padInfo(post.options) : [{ name: '', price: '' }, { name: '', price: '' }, { name: '', price: '' }]))
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const showPrice = t.showPrice !== false

  function setFile(i, f) {
    setFiles((list) => list.map((x, idx) => (idx === i ? f : x)))
  }

  function removePhoto(i) {
    setFiles((list) => list.map((x, idx) => (idx === i ? null : x)))
    setExisting((list) => list.map((x, idx) => (idx === i ? null : x)))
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
    setExisting(editing ? pad3(post.images) : [null, null, null])
    setTitle(editing ? post.title || '' : '')
    setPrice(editing && post.price != null ? String(post.price) : '')
    setCaption(editing ? post.caption || '' : '')
    setExtras(editing && post.details ? { ...post.details } : {})
    setSlotInfo(editing ? padInfo(post.options) : [{ name: '', price: '' }, { name: '', price: '' }, { name: '', price: '' }])
    if (editing && onDone) onDone()
  }

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    const kept = existing.filter(Boolean).length
    const picked = files.filter(Boolean)
    const pickedInfo = files.map((f, i) => (f ? slotInfo[i] : null)).filter(Boolean)
    const keptInfo = existing.map((u, i) => (u ? slotInfo[i] : null)).filter(Boolean)
    const name = title.trim()
    if (picked.length + kept === 0) return setMsg('Add at least one photo.')
    if (name.length < 2) return setMsg('Add the ' + t.titleLabel.toLowerCase() + '.')
    if (showPrice && t.priceRequired && !price.trim() && ![...pickedInfo, ...keptInfo].some((x) => x.price.trim())) return setMsg('Add the price.')

    if (
      editing &&
      post.status === 'approved' &&
      !window.confirm('Saving sends this post back for approval and hides it until then. Continue?')
    ) {
      return
    }

    setSaving(true)
    try {
      // Upload only the slots the owner replaced; keep the rest as they are.
      const urls = []
      for (let i = 0; i < 3; i++) {
        if (files[i]) urls.push(await uploadPlaceImage(files[i]))
        else urls.push(existing[i] || null)
      }
      const finalImages = urls.filter(Boolean)
      const finalInfo = urls.map((u, i) => (u ? slotInfo[i] : null)).filter(Boolean)
      const details = {}
      t.fields.forEach((f) => {
        const v = (extras[f.key] || '').trim()
        if (v) details[f.key] = v
      })

      if (editing) {
        const updates = {
          title: name,
          images: finalImages,
          // An edited post goes back for approval, like an edited Page.
          status: 'pending',
        }
        if (caption.trim()) updates.caption = caption.trim()
        else updates.caption = deleteField()
        if (price.trim()) updates.price = price.trim()
        else updates.price = deleteField()
        if (finalInfo.some((x) => x.name.trim() || x.price.trim())) {
          updates.options = finalInfo.map((x) => ({ name: x.name.trim(), price: x.price.trim() }))
        } else {
          updates.options = deleteField()
        }
        if (Object.keys(details).length > 0) updates.details = details
        else updates.details = deleteField()

        await withTimeout(updateDoc(doc(db, 'placePosts', post.id), updates))
        // Hand the result message to the parent: the form unmounts
        // once the edit is done, so its own message would never show.
        if (onDone) {
          onDone(
            post.status === 'approved'
              ? 'Saved. It will show again after it is approved.'
              : 'Saved. It will show after it is approved.'
          )
        } else {
          close()
          setMsg('Saved.')
        }
        window.dispatchEvent(new Event('places:refresh'))
        return
      }

      const data = {
        placeId: uid,
        placeName: place.name,
        placeLogo: place.logoUrl,
        lat: place.lat,
        lng: place.lng,
        images: finalImages,
        title: name,
        status: 'pending',
        submittedByUid: uid,
        createdAt: serverTimestamp(),
      }
      if (caption.trim()) data.caption = caption.trim()
      if (price.trim()) data.price = price.trim()
      if (finalInfo.some((x) => x.name.trim() || x.price.trim())) {
        data.options = finalInfo.map((x) => ({ name: x.name.trim(), price: x.price.trim() }))
      }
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
      <h3 className="text-base font-semibold">{editing ? 'Edit post' : t.heading}</h3>

      {[0, 1, 2].map((i) => (
        <Slot
          key={i}
          label={i === 0 ? 'Photo 1 (required)' : 'Photo ' + (i + 1) + ' (optional)'}
          file={files[i]}
          existing={existing[i]}
          onFile={(f) => setFile(i, f)}
          onRemove={() => removePhoto(i)}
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

      {showPrice && (files.some(Boolean) || existing.some(Boolean)) && (
        <div className="space-y-2 rounded-lg border border-white/10 p-3">
          <p className="text-sm text-white/70">Different name or price for each photo? (optional)</p>
          {[0, 1, 2].map((i) => (files[i] || existing[i]) && (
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
          {saving ? 'Saving...' : editing ? 'Save changes' : 'Send for approval'}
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
