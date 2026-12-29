import { useState } from 'react'
import { Lightbox } from './ImageCarousel'
import { formatPrice } from '../utils/price'

/**
 * The business's permanent showcase — menu, rooms, products or
 * services, depending on its category. This is separate from the
 * recent-posts feed: it always lists everything the business offers,
 * while posts are for promos and news.
 *
 * menu item fields (places/{placeId}/menu): name, price, description,
 * imageUrl, createdAt.
 */
export default function ProfileMenu({ items, category }) {
  const [open, setOpen] = useState(-1)
  const photos = items.map((i) => i.imageUrl).filter(Boolean)

  const priceText = (it) => {
    if (!it.price) return ''
    const perNight = category === 'hotel' || category === 'resort'
    return formatPrice(it.price) + (perNight ? ' / night' : '')
  }

  // Shops: product grid — photo on top, name, price.
  if (category === 'shop') {
    return (
      <div className="py-4">
        <div className="grid grid-cols-2 gap-3">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => {
                if (it.imageUrl) setOpen(photos.indexOf(it.imageUrl))
              }}
              className="overflow-hidden rounded-xl border border-white/10 bg-white/5 text-left"
            >
              {it.imageUrl ? (
                <img src={it.imageUrl} alt="" className="h-32 w-full object-cover" />
              ) : (
                <div className="h-32 w-full bg-white/5" />
              )}
              <div className="p-3">
                <p className="truncate text-sm font-medium">{it.name}</p>
                {it.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-white/60">{it.description}</p>
                )}
                {it.price && (
                  <p className="mt-1 text-sm font-semibold text-futa-400">{formatPrice(it.price)}</p>
                )}
              </div>
            </button>
          ))}
        </div>
        {open >= 0 && <Lightbox images={photos} start={open} onClose={() => setOpen(-1)} />}
      </div>
    )
  }

  // Churches and mosques: services — name and details, never a price.
  if (category === 'church' || category === 'mosque') {
    return (
      <div className="py-4">
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-medium">{it.name}</p>
              {it.description && <p className="mt-1 text-sm text-white/60">{it.description}</p>}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  // Restaurants, hotels, resorts and everything else: photo cards —
  // dish or room photo, name, description, price (per night for rooms).
  return (
    <div className="py-4">
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.id} className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
            {it.imageUrl && (
              <button
                type="button"
                aria-label={'View photo of ' + it.name}
                onClick={() => setOpen(photos.indexOf(it.imageUrl))}
                className="shrink-0"
              >
                <img src={it.imageUrl} alt="" className="h-20 w-20 rounded-lg object-cover" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{it.name}</p>
              {it.description && <p className="mt-0.5 text-sm text-white/60">{it.description}</p>}
              {it.price && (
                <p className="mt-1 text-sm font-semibold text-futa-400">{priceText(it)}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {open >= 0 && <Lightbox images={photos} start={open} onClose={() => setOpen(-1)} />}
    </div>
  )
}
