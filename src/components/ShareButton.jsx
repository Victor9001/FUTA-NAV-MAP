import { useRef, useState } from 'react'
import { Share2 } from 'lucide-react'

export default function ShareButton({ path, title, text, round, label }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  function flash() {
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  async function share() {
    const url = window.location.origin + path
    if (navigator.share) {
      try {
        await navigator.share({ title: title, text: text, url: url })
        return
      } catch (err) {
        if (err && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      flash()
    } catch (err) {
      window.prompt('Copy this link', url)
    }
  }

  // Pill with a text label, for the profile action row.
  if (label) {
    return (
      <button
        type="button"
        onClick={share}
        className="flex flex-1 items-center justify-center gap-2 rounded-full border border-white/30 py-2.5 text-sm font-semibold"
      >
        <Share2 className="h-4 w-4" />
        {copied ? 'Link copied' : label}
      </button>
    )
  }

  return (
    <span className="relative shrink-0">
      <button
        type="button"
        onClick={share}
        aria-label="Share"
        className={
          'flex h-10 w-10 items-center justify-center border border-white/20 text-white/80 ' +
          (round ? 'rounded-full' : 'rounded-lg')
        }
      >
        <Share2 className="h-5 w-5" />
      </button>
      {copied && (
        <span
          role="status"
          className="absolute -top-9 right-0 whitespace-nowrap rounded bg-white px-2 py-1 text-xs font-medium text-black"
        >
          Link copied
        </span>
      )}
    </span>
  )
}