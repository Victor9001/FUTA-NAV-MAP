import { createElement } from 'react'

// Turns plain-text URLs into clickable links. Only renders text nodes and
// <a> elements — never raw HTML — so text from Firestore cannot inject markup.
const URL_RE =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\.)+(?:com|ng|me|org|net|io|co|app|dev|link|site|xyz|info|tv|gg|ly|gl|to|cc|ai)(?:\/[^\s<>"']*)?/gi

// Strip trailing punctuation and unmatched closing brackets that are
// almost never part of a URL (e.g. the full stop at the end of a sentence,
// or the ")" closing a "(see https://...)" aside).
function cleanUrl(match) {
  let end = match.length
  while (end > 0 && '.,;:!?'.includes(match[end - 1])) end -= 1
  while (end > 0 && (match[end - 1] === ')' || match[end - 1] === ']')) {
    const close = match[end - 1]
    const open = close === ')' ? '(' : '['
    const text = match.slice(0, end)
    const opens = text.split(open).length - 1
    const closes = text.split(close).length - 1
    if (closes > opens) end -= 1
    else break
  }
  return { url: match.slice(0, end), rest: match.slice(end) }
}

export function linkify(text) {
  if (!text) return text
  const parts = []
  let last = 0
  let key = 0
  for (const m of text.matchAll(URL_RE)) {
    const before = m.index > 0 ? text[m.index - 1] : ''
    const isBare = !/^(?:https?:\/\/|www\.)/i.test(m[0])
    // Don't linkify the domain part of an email address, or a bare domain
    // glued to a word (e.g. "john@example.com").
    if (before === '@' || (isBare && /[\w]/.test(before))) continue
    const { url, rest } = cleanUrl(m[0])
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(
      createElement(
        'a',
        {
          key: key++,
          href: /^https?:\/\//i.test(url) ? url : 'https://' + url,
          target: '_blank',
          rel: 'noopener noreferrer',
          className: 'break-all text-futa-400 underline',
        },
        url
      )
    )
    if (rest) parts.push(rest)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
