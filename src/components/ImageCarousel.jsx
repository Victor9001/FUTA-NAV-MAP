import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

const HIDE_BAR = '[&::-webkit-scrollbar]:hidden'

function Scroller({ images, startAt, contain, lock, onTap, onIndex, innerRef }) {
  const local = useRef(null)
  const ref = innerRef || local

  useEffect(() => {
    const el = ref.current
    if (el && startAt > 0) el.scrollLeft = startAt * el.clientWidth
  }, [ref, startAt])

  function onScroll() {
    const el = ref.current
    if (!el || !el.clientWidth) return
    onIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className={'flex h-full w-full snap-x snap-mandatory overflow-x-auto ' + HIDE_BAR}
      style={lock ? { scrollbarWidth: 'none', touchAction: 'pan-x pinch-zoom' } : { scrollbarWidth: 'none' }}
    >
      {images.map((src, i) => (
        <div
          key={src + i}
          className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center"
        >
          <img
            src={src}
            alt=""
            draggable={false}
            loading={i === 0 ? 'eager' : 'lazy'}
            onClick={onTap ? () => onTap(i) : undefined}
            className={
              'h-full w-full ' +
              (contain ? 'object-contain' : 'object-cover') +
              (onTap ? ' cursor-pointer' : '')
            }
          />
        </div>
      ))}
    </div>
  )
}

export function Lightbox({ images, start, onClose }) {
  const [index, setIndex] = useState(start)
  const boxRef = useRef(null)

  function go(d) {
    const el = boxRef.current
    if (!el) return
    const next = Math.min(images.length - 1, Math.max(0, index + d))
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const arrow =
    'absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 sm:flex'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photos"
      className="fixed inset-0 z-[100] flex flex-col bg-black"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm text-white/70">{index + 1} / {images.length}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <Scroller
          images={images}
          startAt={start}
          contain
          lock
          innerRef={boxRef}
          onIndex={setIndex}
        />
        {index > 0 && (
          <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={arrow + ' left-3'}>
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        {index < images.length - 1 && (
          <button type="button" aria-label="Next photo" onClick={() => go(1)} className={arrow + ' right-3'}>
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  )
}

export default function ImageCarousel({ images }) {
  const list = Array.isArray(images) ? images.filter(Boolean) : []
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(-1)

  if (list.length === 0) return null

  return (
    <>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-white/10 bg-white/5">
        <Scroller images={list} startAt={0} onTap={(i) => setOpen(i)} onIndex={setIndex} />
        {list.length > 1 && (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
            {index + 1}/{list.length}
          </span>
        )}
      </div>
      {list.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
          {list.map((src, i) => (
            <span
              key={src + i}
              className={'h-1.5 w-1.5 rounded-full ' + (i === index ? 'bg-futa-400' : 'bg-white/25')}
            />
          ))}
        </div>
      )}
      {open >= 0 && <Lightbox images={list} start={open} onClose={() => setOpen(-1)} />}
    </>
  )
}