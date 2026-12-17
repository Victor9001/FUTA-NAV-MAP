import { useState } from 'react'
import { Lightbox } from './ImageCarousel'
import { formatPrice } from '../utils/price'

export default function ProfileMenu({ items }) {
  const [open, setOpen] = useState(-1)
  const photos = items.map((i) => i.imageUrl).filter(Boolean)

  return (
    <div className="py-4">
      <ul className="divide-y divide-white/10 border-y border-white/10">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 py-3">
            {it.imageUrl && (
              <button
                type="button"
                aria-label={'View photo of ' + it.name}
                onClick={() => setOpen(photos.indexOf(it.imageUrl))}
                className="shrink-0"
              >
                <img
                  src={it.imageUrl}
                  alt=""
                  className="h-16 w-16 rounded-lg border border-white/10 object-cover"
                />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{it.name}</p>
              {it.description && <p className="mt-0.5 text-sm text-white/60">{it.description}</p>}
            </div>
            {it.price && (
              <p className="shrink-0 text-sm font-semibold text-futa-400">{formatPrice(it.price)}</p>
            )}
          </li>
        ))}
      </ul>
      {open >= 0 && <Lightbox images={photos} start={open} onClose={() => setOpen(-1)} />}
    </div>
  )
}