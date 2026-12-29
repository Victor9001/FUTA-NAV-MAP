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
 *
 * There is no checkout on FUTA Nav, so every item carries a button
 * that opens the seller's WhatsApp chat with a message about that
 * exact item — including its photo link, so the seller sees what the
 * buyer is asking about.
 */
const BUTTON_LABELS = {
  restaurant: 'Order on WhatsApp',
  hotel: 'Book on WhatsApp',
  resort: 'Book on WhatsApp',
  shop: 'Buy on WhatsApp',
  church: 'Ask on WhatsApp',
  mosque: 'Ask on WhatsApp',
  other: 'Chat on WhatsApp',
}

const WA_BTN =
  'mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98]'

export default function ProfileMenu({ items, category, whatsapp, businessName }) {
  const [open, setOpen] = useState(-1)
  const photos = items.map((i) => i.imageUrl).filter(Boolean)
  const buttonLabel = BUTTON_LABELS[category] || 'Chat on WhatsApp'

  const priceText = (it) => {
    if (!it.price) return ''
    const perNight = category === 'hotel' || category === 'resort'
    return formatPrice(it.price) + (perNight ? ' / night' : '')
  }

  // WhatsApp deep link for one item: names the item, its price, and
  // carries its photo link, which WhatsApp shows as a preview in the
  // chat so the seller sees exactly what the buyer tapped on.
  function waLink(it) {
    if (!whatsapp) return null
    const price = priceText(it)
    let msg
    if (category === 'restaurant') {
      msg = `Hi ${businessName}, I'd like to order ${it.name}${price ? ` (${price})` : ''}.`
    } else if (category === 'hotel' || category === 'resort') {
      msg = `Hi ${businessName}, I'd like to book ${it.name}${price ? ` (${price})` : ''}.`
    } else if (category === 'church' || category === 'mosque') {
      msg = `Hi ${businessName}, I'd like to know more about ${it.name}.`
    } else {
      msg = `Hi ${businessName}, I'm interested in ${it.name}${price ? ` (${price})` : ''}.`
    }
    if (it.imageUrl) msg += ` ${it.imageUrl}`
    return `https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`
  }

  function WaButton({ item }) {
    const href = waLink(item)
    if (!href) return null
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={WA_BTN}>
        {buttonLabel}
      </a>
    )
  }

  // Shops: product grid — photo on top, name, price, buy button.
  if (category === 'shop') {
    return (
      <div className="py-4">
        <div className="grid grid-cols-2 gap-3">
          {items.map((it) => (
            <article
              key={it.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5"
            >
              <button
                type="button"
                onClick={() => {
                  if (it.imageUrl) setOpen(photos.indexOf(it.imageUrl))
                }}
                className="block w-full"
                aria-label={it.imageUrl ? 'View photo of ' + it.name : undefined}
              >
                {it.imageUrl ? (
                  <img src={it.imageUrl} alt="" className="h-36 w-full object-cover" />
                ) : (
                  <div className="h-36 w-full bg-gradient-to-br from-futa-400/20 to-white/5" />
                )}
              </button>
              <div className="flex flex-1 flex-col p-3">
                <p className="text-sm font-semibold leading-snug">{it.name}</p>
                {it.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-white/60">
                    {it.description}
                  </p>
                )}
                {it.price && (
                  <p className="mt-1.5 text-sm font-bold text-futa-400">{formatPrice(it.price)}</p>
                )}
                <div className="mt-auto">
                  <WaButton item={it} />
                </div>
              </div>
            </article>
          ))}
        </div>
        {open >= 0 && <Lightbox images={photos} start={open} onClose={() => setOpen(-1)} />}
      </div>
    )
  }

  // Churches and mosques: service cards — name and details, never a
  // price, with an ask button.
  if (category === 'church' || category === 'mosque') {
    return (
      <div className="py-4">
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold">{it.name}</p>
              {it.description && (
                <p className="mt-1 text-sm leading-relaxed text-white/60">{it.description}</p>
              )}
              <WaButton item={it} />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  // Restaurants, hotels, resorts and everything else: image-led cards
  // — photo on top, name, description, price, order/book button.
  return (
    <div className="py-4">
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((it) => (
          <li
            key={it.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5"
          >
            <button
              type="button"
              onClick={() => {
                if (it.imageUrl) setOpen(photos.indexOf(it.imageUrl))
              }}
              className="block w-full"
              aria-label={it.imageUrl ? 'View photo of ' + it.name : undefined}
            >
              {it.imageUrl ? (
                <img src={it.imageUrl} alt="" className="h-44 w-full object-cover" />
              ) : (
                <div className="h-44 w-full bg-gradient-to-br from-futa-400/20 to-white/5" />
              )}
            </button>
            <div className="flex flex-1 flex-col p-4">
              <p className="font-semibold leading-snug">{it.name}</p>
              {it.description && (
                <p className="mt-1 text-sm leading-relaxed text-white/60">{it.description}</p>
              )}
              {it.price && (
                <p className="mt-2 text-base font-bold text-futa-400">{priceText(it)}</p>
              )}
              <div className="mt-auto">
                <WaButton item={it} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {open >= 0 && <Lightbox images={photos} start={open} onClose={() => setOpen(-1)} />}
    </div>
  )
}
