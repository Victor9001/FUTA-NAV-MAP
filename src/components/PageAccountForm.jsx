import { useState } from 'react'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from '../utils/withTimeout'
import { ACCOUNT_NAME, KINDS } from '../data/account'

const FIELD =
  'mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-futa-400'

export default function PageAccountForm({ uid, defaultKind, onDone, onCancel }) {
  const [kind, setKind] = useState(defaultKind || '')
  const [agree, setAgree] = useState(false)
  const [msg, setMsg] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    if (!kind) return setMsg('Choose what kind of place your Page is for.')
    if (!agree) return setMsg('Tick the box to continue.')
    setSaving(true)
    try {
      await withTimeout(
        setDoc(doc(db, 'pageAccounts', uid), {
          kind: kind,
          acceptedTermsAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        })
      )
      onDone()
    } catch (err) {
      console.error('Page account failed:', err)
      setMsg(
        err && err.message === 'timeout'
          ? 'No connection. Check and try again.'
          : 'Could not create it. If you already made one, reload the page.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <h2 className="text-base font-semibold">Create a {ACCOUNT_NAME}</h2>
      <p className="text-sm text-white/60">
        A Page lets a shop, restaurant, hotel, resort, church or mosque show its profile, menu and
        posts on Discover. We review every Page before it goes live. The type cannot be changed
        later, so choose carefully.
      </p>

      <label className="block text-sm text-white/70">
        What kind of place is it?
        <select className={FIELD} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Choose</option>
          {KINDS.map((k) => (
            <option key={k[0]} value={k[0]}>{k[1]}</option>
          ))}
        </select>
      </label>

      <label className="flex items-start gap-2 text-sm text-white/70">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-1"
        />
        <span>
          I accept the Terms, and I understand my Page name, photos, location and WhatsApp number will be public.
        </span>
      </label>

      {msg && <p role="status" className="text-sm text-amber-400">{msg}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-futa-400 px-5 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {saving ? 'Creating...' : 'Create'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-full border border-white/20 px-5 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}