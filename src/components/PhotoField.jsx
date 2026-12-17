import { useEffect, useState } from 'react'
import { checkPhoto } from '../utils/uploadImage'

export default function PhotoField({ label, hint, file, existing, onFile, round }) {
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

  const shown = preview || existing || ''

  return (
    <label className="block text-sm text-white/70">
      {label}
      {shown && (
        <img
          src={shown}
          alt=""
          className={
            'mt-2 border border-white/10 object-cover ' +
            (round ? 'h-20 w-20 rounded-full' : 'h-24 w-full rounded-lg')
          }
        />
      )}
      <input
        type="file"
        accept="image/*"
        onChange={pick}
        className="mt-2 block w-full text-sm text-white/70"
      />
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
      {err && (
        <span role="alert" className="mt-1 block text-sm text-amber-400">
          {err}
        </span>
      )}
    </label>
  )
}