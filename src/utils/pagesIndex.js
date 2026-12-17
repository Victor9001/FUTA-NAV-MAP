import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import { db } from '../firestore'
import { withTimeout } from './withTimeout'

const CACHE_KEY = 'futanav_pages_v2'
const CACHE_MS = 10 * 60 * 1000

export function fold(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export async function loadPages() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (raw) {
      const c = JSON.parse(raw)
      if (c && Array.isArray(c.list) && Date.now() - c.t < CACHE_MS) return c.list
    }
  } catch (e) {
    /* ignore a broken cache */
  }
  const snap = await withTimeout(
    getDocs(query(collection(db, 'places'), where('status', '==', 'approved'), limit(300)))
  )
  const list = snap.docs.map((d) => {
    const v = d.data()
    return {
      id: d.id,
      name: v.name || '',
      category: v.category || 'other',
      tagline: v.tagline || '',
      locationNote: v.locationNote || '',
      logoUrl: v.logoUrl || '',
      lat: v.lat,
      lng: v.lng,
    }
  })
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), list: list }))
  } catch (e) {
    /* storage may be full or blocked */
  }
  return list
}