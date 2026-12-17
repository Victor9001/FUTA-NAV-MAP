export const ACCOUNT_NAME = 'Page account'

export const KINDS = [
  ['restaurant', 'Restaurant'],
  ['hotel', 'Hotel'],
  ['resort', 'Resort'],
  ['shop', 'Shop'],
  ['church', 'Church'],
  ['mosque', 'Mosque'],
  ['other', 'Other'],
]

export function kindLabel(kind) {
  const found = KINDS.find((k) => k[0] === kind)
  return found ? found[1] : 'Place'
}