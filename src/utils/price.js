const NAIRA = '\u20A6'

function group(match, int, dec) {
  const n = Number(int.replace(/,/g, ''))
  if (!Number.isFinite(n)) return match
  return NAIRA + n.toLocaleString('en-NG') + (dec || '')
}

export function formatPrice(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  let t = s.replace(/(^|[^A-Za-z])(?:NGN|N|#)\s?(?=\d)/gi, '$1' + NAIRA)
  if (t.indexOf(NAIRA) === -1) {
    const range = /(\d[\d,]*(?:\.\d+)?)(\s*(?:-|to)\s*)(\d[\d,]*(?:\.\d+)?)/i
    if (range.test(t)) {
      t = t.replace(range, (m, a, sep, b) => NAIRA + a + sep + NAIRA + b)
    } else {
      t = t.replace(/\d[\d,]*(?:\.\d+)?/, (m) => NAIRA + m)
    }
  }
  return t.replace(/\u20A6\s?(\d[\d,]*)(\.\d+)?/g, group)
}