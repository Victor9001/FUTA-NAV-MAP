export const DETAIL_LABELS = {
  ingredients: 'Ingredients',
  serves: 'Serves',
  availability: 'Availability',
  guests: 'Sleeps',
  amenities: 'Amenities',
  condition: 'Condition',
  when: 'When',
  note: 'Note',
}

const restaurant = {
  heading: 'New dish',
  titleLabel: 'Dish name',
  titleHint: 'For example: Jollof rice and chicken',
  priceLabel: 'Price',
  priceHint: 'For example: N2,500',
  priceRequired: true,
  captionLabel: 'Description (optional)',
  fields: [
    { key: 'ingredients', label: 'Ingredients (optional)', max: 200 },
    { key: 'serves', label: 'Serves how many (optional)', max: 40 },
    {
      key: 'availability',
      label: 'Availability (optional)',
      options: ['Available today', 'Always available', 'Pre-order only'],
    },
  ],
}

const hotel = {
  heading: 'New room or package',
  titleLabel: 'Room or package name',
  titleHint: 'For example: Deluxe room',
  priceLabel: 'Price per night',
  priceHint: 'For example: N25,000',
  priceRequired: true,
  captionLabel: 'About it (optional)',
  fields: [
    { key: 'guests', label: 'Sleeps how many (optional)', max: 40 },
    { key: 'amenities', label: 'Amenities (optional)', max: 200 },
    { key: 'note', label: 'Booking note (optional)', max: 200 },
  ],
}

const shop = {
  heading: 'New product',
  titleLabel: 'Product name',
  titleHint: 'For example: Wireless earbuds',
  priceLabel: 'Price',
  priceHint: 'For example: N15,000',
  priceRequired: true,
  captionLabel: 'Description (optional)',
  fields: [
    {
      key: 'condition',
      label: 'Condition (optional)',
      options: ['New', 'Used', 'UK used'],
    },
    { key: 'note', label: 'Extra details (optional)', max: 200 },
  ],
}

const worship = {
  heading: 'New announcement',
  titleLabel: 'Title',
  titleHint: 'For example: Sunday service',
  showPrice: false,
  captionLabel: 'Details (optional)',
  fields: [
    { key: 'when', label: 'Day and time (optional)', max: 80 },
    { key: 'note', label: 'Anything visitors should know (optional)', max: 200 },
  ],
}

const other = {
  heading: 'New post',
  titleLabel: 'Title',
  titleHint: '',
  priceLabel: 'Price (optional)',
  priceHint: '',
  priceRequired: false,
  captionLabel: 'Description (optional)',
  fields: [{ key: 'note', label: 'Extra details (optional)', max: 200 }],
}

export const TEMPLATES = {
  restaurant: restaurant,
  hotel: hotel,
  resort: hotel,
  shop: shop,
  church: worship,
  mosque: worship,
  other: other,
}

export function templateFor(category) {
  return TEMPLATES[category] || other
}

export const MENU_TITLES = {
  restaurant: 'Menu',
  hotel: 'Rooms and rates',
  resort: 'Rooms and rates',
  shop: 'Products',
  church: 'Services',
  mosque: 'Services',
  other: 'Price list',
}

export function menuTitle(category) {
  return MENU_TITLES[category] || 'Price list'
}

export function menuNeedsPrice(category) {
  return category !== 'church' && category !== 'mosque'
}