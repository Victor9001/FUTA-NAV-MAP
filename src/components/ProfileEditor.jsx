import { useState } from 'react'
import { X } from 'lucide-react'
import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import { uploadPlaceImage } from '../utils/uploadImage'
import PhotoField from './PhotoField'

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'

export default function ProfileEditor({ place, onClose, onSaved }) {
  const [tagline, setTagline] = useState(place.tagline || '')
  const [story, setStory] = useState(place.story || '')
  const [hours, setHours] = useState(place.hours || '')
  const [note, setNote] = useState(place.locationNote || '')
  const [logoFile, setLogoFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [removeCover, setRemoveCover] = useState(false)
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(e) {
    e.preventDefault()
    setMsg('')
    const loc = note.trim()
    if (loc.length < 3) return setMsg('Describe where you are, for example: opposite the main gate.')

    setSaving(true)
    try {
      const changes = { locationNote: loc }
      const next = { ...place, locationNote: loc }

      const text = (key, value) => {
        const v = value.trim()
        if (v) {
          changes[key] = v
          next[key] = v
        } else if (place[key]) {
          changes[key] = deleteField()
          delete next[key]
        }
      }
      text('tagline', tagline)
      text('story', story)
      text('hours', hours)

      if (logoFile) {
        const u = await uploadPlaceImage(logoFile)
        changes.logoUrl = u
        next.logoUrl = u
      }
      if (coverFile) {
        const u = await uploadPlaceImage(coverFile)
        changes.coverUrl = u
        next.coverUrl = u
      } else if (removeCover && place.coverUrl) {
        changes.coverUrl = deleteField()
        delete next.coverUrl
      }

      await withTimeout(updateDoc(doc(db, 'places', place.id), changes))
      onSaved(next)
    } catch (err) {
      console.error('Profile save failed:', err)
      setMsg(
        err && err.message === 'timeout'
          ? 'No connection. It may still have saved, so check your Page.'
          : err && err.message === 'big'
            ? 'A photo is over 10 MB. Pick a smaller one.'
            : err && err.message === 'type'
              ? 'A photo could not be read. Take a screenshot of it and use that.'
              : 'Could not save. Try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
      className="fixed inset-0 z-[90] overflow-y-auto bg-black"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <form onSubmit={save} className="mx-auto max-w-2xl px-6 pb-16">
        <div className="sticky top-0 z-10 -mx-6 flex items-center justify-between border-b border-white/10 bg-black px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
          <h2 className="text-base font-semibold">Edit profile</h2>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-futa-400 px-4 py-1.5 text-sm font-semibold text-ink disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <PhotoField
            label="Profile picture"
            hint="Pick a new one to replace it."
            file={logoFile}
            existing={place.logoUrl}
            onFile={setLogoFile}
            round
          />

          <PhotoField
            label="Cover photo"
            file={coverFile}
            existing={removeCover ? '' : place.coverUrl}
            onFile={setCoverFile}
          />
          {place.coverUrl && !coverFile && (
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input
                type="checkbox"
                checked={removeCover}
                onChange={(e) => setRemoveCover(e.target.checked)}
              />
              Remove my cover photo
            </label>
          )}

          <label className="block text-sm text-white/70">
            Bio
            <input
              className={FIELD}
              maxLength={120}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </label>

          <label className="block text-sm text-white/70">
            Our story
            <textarea
              className={FIELD}
              rows={6}
              maxLength={1000}
              value={story}
              onChange={(e) => setStory(e.target.value)}
            />
          </label>

          <label className="block text-sm text-white/70">
            Opening hours or service times
            <input
              className={FIELD}
              maxLength={200}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </label>

          <label className="block text-sm text-white/70">
            Where are you?
            <input
              className={FIELD}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <p className="text-xs text-white/40">
            To change your name, WhatsApp number or pin, use "Change name, number or pin" on the
            Discover tab. Those changes are reviewed first.
          </p>

          {msg && <p role="status" className="text-sm text-amber-400">{msg}</p>}
        </div>
      </form>
    </div>
  )
}