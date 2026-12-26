import type { CellarItem, Checkin, Wine, WineSnap } from './types'
import { checkinCost, isBubbly } from './util'

/** One wine as you rated it: the average of your scored check-ins of it. */
export interface RatedWine { wineId: string; wine: WineSnap; rating: number; count: number }

/** A slice of your check-ins (a type, country, grape, store…): how many, how good, and its best wine. */
export interface Group { key: string; count: number; avg: number | null; best: RatedWine | null }

export interface MonthStat { month: string; count: number; avg: number | null }

export interface Stats {
  total: number
  uniqueWines: number
  avg: number
  spent: number
  /** Most drunk first. */
  byType: Group[]
  /** Best rated first (unrated last), then most drunk. */
  countries: Group[]
  grapes: Group[]
  regions: Group[]
  stores: Group[]
  topWines: RatedWine[]
  /** Only once there are enough rated wines for "least" to mean something. */
  lowestWine: RatedWine | null
  flavours: [string, number][]
  occasions: [string, number][]
  pairings: [string, number][]
  company: [string, number][]
  buyAgainPct: number
  bottles: number
  glasses: number
  /** The last 12 months, oldest first. */
  months: MonthStat[]
  money: {
    avgBottle: number | null
    avgGlass: number | null
    priciest: { c: Checkin; price: number } | null
    /** Your best-rated bottle at or under your average bottle price. */
    bestValue: { c: Checkin; price: number } | null
  }
}

const top = (m: Map<string, number>, n = 5) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
const bump = (m: Map<string, number>, k: string) => k && m.set(k, (m.get(k) ?? 0) + 1)
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
/** Same word, different capitals ("risotto", "Risotto") counts once, shown as first written. */
function bumpText(m: Map<string, number>, names: Map<string, string>, raw: string) {
  const v = raw.trim(); if (!v) return
  const k = v.toLowerCase(); if (!names.has(k)) names.set(k, v)
  m.set(k, (m.get(k) ?? 0) + 1)
}
const topText = (m: Map<string, number>, names: Map<string, string>, n = 5) =>
  top(m, n).map(([k, c]) => [names.get(k) ?? k, c] as [string, number])

const byRating = (a: RatedWine, b: RatedWine) => b.rating - a.rating || b.count - a.count

/** Per wine: your average score, over your scored check-ins of it. */
function rateWines(checkins: Checkin[]): Map<string, RatedWine> {
  const acc = new Map<string, { wine: WineSnap; sum: number; n: number }>()
  for (const c of checkins) {
    if (c.rating <= 0) continue
    const a = acc.get(c.wineId) ?? { wine: c.wine, sum: 0, n: 0 }
    a.sum += c.rating; a.n++
    acc.set(c.wineId, a)
  }
  return new Map([...acc].map(([wineId, a]) => [wineId, { wineId, wine: a.wine, rating: a.sum / a.n, count: a.n }]))
}

function groupBy(checkins: Checkin[], rated: Map<string, RatedWine>, keysOf: (c: Checkin) => string[]): Group[] {
  const groups = new Map<string, { count: number; scores: number[]; wines: Set<string> }>()
  for (const c of checkins) {
    for (const key of keysOf(c)) {
      if (!key) continue
      const g = groups.get(key) ?? { count: 0, scores: [], wines: new Set<string>() }
      g.count++
      if (c.rating > 0) g.scores.push(c.rating)
      g.wines.add(c.wineId)
      groups.set(key, g)
    }
  }
  return [...groups].map(([key, g]) => ({
    key, count: g.count, avg: mean(g.scores),
    best: [...g.wines].map((id) => rated.get(id)).filter((w): w is RatedWine => !!w).sort(byRating)[0] ?? null,
  }))
}
const bestFirst = (a: Group, b: Group) => (b.avg ?? -1) - (a.avg ?? -1) || b.count - a.count

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export function computeStats(checkins: Checkin[], wines: Map<string, Wine>, now = new Date()): Stats {
  const rated = rateWines(checkins)
  const scores = checkins.filter((c) => c.rating > 0).map((c) => c.rating)
  const ranked = [...rated.values()].sort(byRating)

  const flavours = new Map<string, number>()
  const occasions = new Map<string, number>()
  const pairings = new Map<string, number>(), pairingNames = new Map<string, string>()
  const company = new Map<string, number>()
  for (const c of checkins) {
    for (const t of c.tags) bump(flavours, t)
    bump(occasions, c.occasion)
    bumpText(pairings, pairingNames, c.pairing)
    for (const n of c.withNames) bump(company, n)
  }

  // The last 12 months, this one included, so a quiet month shows as a gap.
  const months: MonthStat[] = []
  for (let i = 11; i >= 0; i--) {
    const key = monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1))
    const these = checkins.filter((c) => c.drankAt.slice(0, 7) === key)
    months.push({ month: key, count: these.length, avg: mean(these.filter((c) => c.rating > 0).map((c) => c.rating)) })
  }

  const bottleBuys = checkins.filter((c) => c.serving !== 'glass' && c.price != null && c.price > 0)
  const glassBuys = checkins.filter((c) => c.serving === 'glass' && c.price != null && c.price > 0)
  const avgBottle = mean(bottleBuys.map((c) => c.price!))
  const priciest = bottleBuys.sort((a, b) => b.price! - a.price!)[0]
  const valuePicks = avgBottle == null || bottleBuys.length < 3 ? [] : bottleBuys.filter((c) => c.rating > 0 && c.price! <= avgBottle)
  const bestValue = valuePicks.sort((a, b) => b.rating - a.rating || a.price! - b.price!)[0]

  const bottles = checkins.filter((c) => c.serving !== 'glass').length
  return {
    total: checkins.length,
    uniqueWines: new Set(checkins.map((c) => c.wineId)).size,
    avg: mean(scores) ?? 0,
    spent: checkins.reduce((s, c) => s + checkinCost(c), 0),
    byType: groupBy(checkins, rated, (c) => [c.wine.type]).sort((a, b) => b.count - a.count || bestFirst(a, b)),
    countries: groupBy(checkins, rated, (c) => [c.wine.country]).sort(bestFirst),
    grapes: groupBy(checkins, rated, (c) => wines.get(c.wineId)?.grapes ?? []).sort(bestFirst),
    regions: groupBy(checkins, rated, (c) => [wines.get(c.wineId)?.region ?? '']).sort(bestFirst),
    stores: groupBy(checkins.filter((c) => c.serving !== 'glass'), rated, (c) => [c.storeName.trim()]).sort((a, b) => b.count - a.count || bestFirst(a, b)),
    topWines: ranked.slice(0, 5),
    lowestWine: ranked.length >= 6 ? ranked[ranked.length - 1] : null,
    flavours: top(flavours, 10),
    occasions: top(occasions, 4),
    pairings: topText(pairings, pairingNames, 4),
    company: top(company, 4),
    buyAgainPct: checkins.length ? Math.round((checkins.filter((c) => c.buyAgain).length / checkins.length) * 100) : 0,
    bottles,
    glasses: checkins.length - bottles,
    months,
    money: {
      avgBottle,
      avgGlass: mean(glassBuys.map((c) => c.price!)),
      priciest: priciest ? { c: priciest, price: priciest.price! } : null,
      bestValue: bestValue && bestValue.id !== priciest?.id ? { c: bestValue, price: bestValue.price! } : null,
    },
  }
}

export interface Badge { id: string; emoji: string; name: string; how: string; earned: boolean; progress: string }

export function computeBadges(checkins: Checkin[], wines: Map<string, Wine>, friendCount: number, cellar: CellarItem[] | null): Badge[] {
  const n = checkins.length
  const countries = new Set(checkins.map((c) => c.wine.country).filter(Boolean)).size
  const grapes = new Set(checkins.flatMap((c) => wines.get(c.wineId)?.grapes ?? [])).size
  const types = new Set<string>(checkins.map((c) => (isBubbly(c.wine.type) ? 'sparkling' : c.wine.type)))
  const colours = ['red', 'white', 'rosé', 'sparkling'].filter((t) => types.has(t)).length
  const notes = checkins.filter((c) => c.notes.trim().length >= 20).length
  const moments = checkins.filter((c) => c.momentPhotos.length > 0).length
  const stores = new Set(checkins.map((c) => c.storeName).filter(Boolean)).size
  const bubbles = checkins.filter((c) => isBubbly(c.wine.type)).length
  const shared = checkins.filter((c) => c.withUids.length > 0).length
  const bottles = cellar?.reduce((s, i) => s + i.quantity, 0) ?? 0
  const b = (id: string, emoji: string, name: string, how: string, have: number, need: number): Badge =>
    ({ id, emoji, name, how, earned: have >= need, progress: `${Math.min(have, need)}/${need}` })
  const list = [
    b('first', '🍷', 'First sip', 'Log your first wine', n, 1),
    b('ten', '🥂', 'Regular', 'Log 10 wines', n, 10),
    b('fifty', '🎓', 'Sommelier in training', 'Log 50 wines', n, 50),
    b('globe', '🌍', 'Globetrotter', 'Drink wines from 5 countries', countries, 5),
    b('grapes', '🍇', 'Grape explorer', 'Try 10 different grapes', grapes, 10),
    b('colours', '🌈', 'Full spectrum', 'Log a red, white, rosé and a bubbly', colours, 4),
    b('critic', '✍️', 'Critic', 'Write 10 proper tasting notes', notes, 10),
    b('moments', '📸', 'Moment keeper', 'Add moment photos to 5 check-ins', moments, 5),
    b('local', '🛍️', 'Local hero', 'Buy from 5 different stores', stores, 5),
    b('bubbles', '🍾', 'Bubbles', 'Log 3 sparkling wines or champagnes', bubbles, 3),
    b('together', '🫶', 'Better together', 'Tag friends in 5 check-ins', shared, 5),
    b('social', '👋', 'Good company', 'Have 3 friends', friendCount, 3),
  ]
  if (cellar) list.push(b('cellar', '🗄️', 'Cellar master', 'Keep 12 bottles at home', bottles, 12))
  return list
}
