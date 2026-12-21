import { Timestamp } from 'firebase/firestore'
import { SEED_WINES } from '../../data/seedWines'
import type { Wine } from '../types'
import { snapOf } from '../util'

/**
 * The sample account for the "Take the tour" preview: Noor, three friends
 * who share what they drink, a friend request waiting, a few weeks of
 * check-ins with cheers and comments, a cellar (one bottle already open) and
 * a wishlist. Dates are relative to today, so the feed is always recent.
 * Every wine comes from the bundled catalogue.
 */

type Doc = Record<string, unknown>

const PEOPLE = [
  { id: 'demo-noor', displayName: 'Noor', username: 'noor', bio: 'Rhône reds, cold Riesling, and anything with bubbles.' },
  { id: 'demo-daan', displayName: 'Daan', username: 'daan', bio: 'Rioja is a personality trait.' },
  { id: 'demo-eva', displayName: 'Eva', username: 'eva.w', bio: 'Natural wine, mostly orange.' },
  { id: 'demo-lars', displayName: 'Lars', username: 'lars', bio: '' },
  { id: 'demo-femke', displayName: 'Femke', username: 'femke', bio: 'New here!' },
  { id: 'demo-bram', displayName: 'Bram', username: 'bram', bio: '' },
]

function wine(name: string, producer: string): Wine {
  const w = SEED_WINES.find((x) => x.name === name && x.producer === producer)
    ?? SEED_WINES.find((x) => x.producer === producer)
    ?? SEED_WINES[0]
  return w
}

const isoDaysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const hoursAgo = (h: number) => Timestamp.fromMillis(Date.now() - h * 3600000)

export function buildDemoData(me: string): Record<string, Doc> {
  const data: Record<string, Doc> = {}
  const created = hoursAgo(24 * 60)
  const person = (id: string) => PEOPLE.find((p) => p.id === id)!

  for (const p of PEOPLE) {
    data[`users/${p.id}`] = {
      displayName: p.displayName, username: p.username, photoURL: '', bio: p.bio, createdAt: created,
      shareHistory: true, shareCellar: p.id === 'demo-daan',
    }
    data[`usernames/${p.username}`] = { uid: p.id }
  }
  // The welcome slides would open first; the guided tour covers them.
  data[`users/${me}`] = { ...data[`users/${me}`], guideSeen: true }

  const friends: [string, string][] = [
    [me, 'demo-daan'], [me, 'demo-eva'], [me, 'demo-lars'], ['demo-daan', 'demo-eva'],
  ]
  const friendsOf = (uid: string) => friends.flatMap(([a, b]) => (a === uid ? [b] : b === uid ? [a] : []))
  for (const [a, b] of friends) {
    const users = [a, b].sort()
    data[`friendships/${users.join('_')}`] = { users, requestedBy: a, status: 'accepted', createdAt: created, acceptedAt: created }
  }
  const pending = [me, 'demo-femke'].sort()
  data[`friendships/${pending.join('_')}`] = { users: pending, requestedBy: 'demo-femke', status: 'pending', createdAt: hoursAgo(5) }

  // Check-ins, newest first.
  const checkins: {
    id: string; uid: string; w: Wine; rating: number; vintage: number | null; daysAgo: number; hour: number
    store?: [string, string]; price?: number | null; glass?: { glasses: number; price: number }
    notes?: string; tags?: string[]; occasion?: string; pairing?: string; location?: string
    with?: string[]; buyAgain?: boolean; cheers?: string[]; comments?: [string, string][]
  }[] = [
    { id: 'demo-c1', uid: 'demo-daan', w: wine('Rioja Reserva', 'Muga'), rating: 8.75, vintage: 2019, daysAgo: 0, hour: 3,
      store: ['gall-gall', 'Gall & Gall'], price: 24.99, notes: 'Vanilla and dark cherry, still a long way to go. Opened it an hour early, worth it.',
      tags: ['full-bodied', 'oaky', 'berries'], occasion: 'Dinner at home', pairing: 'Lamb stew', buyAgain: true,
      cheers: [me, 'demo-eva'], comments: [[me, 'Save me a glass next time 🍷'], ['demo-daan', 'Bring cheese and it’s a deal']] },
    { id: 'demo-c2', uid: 'demo-eva', w: wine('Grüner Veltliner Federspiel Terrassen', 'Domäne Wachau'), rating: 8, vintage: 2023, daysAgo: 1, hour: 20,
      glass: { glasses: 2, price: 7.5 }, location: 'Wijnbar Proef, Rotterdam', notes: 'White pepper and green apple. Perfect with the oysters.',
      tags: ['crisp', 'mineral', 'citrus'], occasion: 'Restaurant', pairing: 'Oysters', cheers: [me] },
    { id: 'demo-c3', uid: me, w: wine('Côtes du Rhône Parallèle 45', 'Paul Jaboulet Aîné'), rating: 7.5, vintage: 2021, daysAgo: 2, hour: 21,
      store: ['albert-heijn', 'Albert Heijn'], price: 11.49, notes: 'Easy, peppery, a bit thin at the end. Good Tuesday wine.',
      tags: ['spicy', 'fruity', 'smooth'], occasion: 'Just because', pairing: 'Pizza', with: ['demo-lars'], buyAgain: true,
      cheers: ['demo-daan', 'demo-lars'], comments: [['demo-lars', 'The pizza was the real winner']] },
    { id: 'demo-c4', uid: 'demo-lars', w: wine('Cordon Negro Brut', 'Freixenet'), rating: 6.5, vintage: null, daysAgo: 4, hour: 18,
      store: ['jumbo', 'Jumbo'], price: 8.99, notes: 'Does the job for a borrel.', tags: ['light', 'crisp'], occasion: 'Borrel', cheers: ['demo-eva'] },
    { id: 'demo-c5', uid: me, w: wine('Special Cuvée Brut', 'Bollinger'), rating: 9.25, vintage: null, daysAgo: 6, hour: 22,
      store: ['grapedistrict-hillegersberg', 'Grapedistrict Hillegersberg'], price: 54, notes: 'Brioche, baked apple, tiny bubbles. Birthday bottle!',
      tags: ['crisp', 'buttery', 'citrus'], occasion: 'Party', with: ['demo-daan', 'demo-eva'], buyAgain: true,
      cheers: ['demo-daan', 'demo-eva', 'demo-lars'], comments: [['demo-eva', 'Happy birthday!! 🥂'], ['demo-daan', 'Best bottle of the year so far']] },
    { id: 'demo-c6', uid: 'demo-daan', w: wine('Tignanello', 'Antinori'), rating: 9, vintage: 2018, daysAgo: 9, hour: 20,
      glass: { glasses: 1, price: 19 }, location: 'Osteria Vicina', notes: 'Silky, cherries and tobacco. Expensive glass, no regrets.',
      tags: ['tannic', 'earthy', 'smooth'], occasion: 'Date night', cheers: [me] },
    { id: 'demo-c7', uid: 'demo-eva', w: wine('Miraval Rosé', 'Château Miraval'), rating: 7, vintage: 2023, daysAgo: 12, hour: 16,
      store: ['albert-heijn', 'Albert Heijn'], price: 17.99, notes: 'Pretty bottle, pretty pink, a bit polite.', tags: ['dry', 'floral', 'light'], occasion: 'Picnic' },
    { id: 'demo-c8', uid: me, w: wine('Sauvignon Blanc', 'Kim Crawford'), rating: 7.75, vintage: 2024, daysAgo: 15, hour: 19,
      store: ['gall-gall', 'Gall & Gall'], price: 12.99, notes: 'Passion fruit and cut grass, very New Zealand.', tags: ['crisp', 'citrus', 'herbal'],
      occasion: 'Dinner at home', pairing: 'Goat cheese salad', cheers: ['demo-eva'] },
  ]

  const wineTotals = new Map<string, { w: Wine; sum: number; count: number }>()
  for (const c of checkins) {
    const p = person(c.uid)
    const at = hoursAgo(c.daysAgo * 24 + c.hour / 6 + 1)
    data[`checkins/${c.id}`] = {
      uid: c.uid, userName: p.displayName, userPhoto: '', wineId: c.w.id, wine: snapOf(c.w),
      rating: c.rating / 2, vintage: c.vintage, // stored 0–5, shown out of 10
      storeId: c.store?.[0] ?? '', storeName: c.store?.[1] ?? '',
      price: c.glass ? c.glass.price : (c.price ?? null),
      serving: c.glass ? 'glass' : 'bottle', glasses: c.glass ? c.glass.glasses : null,
      notes: c.notes ?? '', tags: c.tags ?? [], occasion: c.occasion ?? '', pairing: c.pairing ?? '', location: c.location ?? '',
      withUids: c.with ?? [], withNames: (c.with ?? []).map((u) => person(u).displayName),
      buyAgain: c.buyAgain ?? false, private: false, momentPhotos: [], bottlePhotos: [],
      drankAt: isoDaysAgo(c.daysAgo), createdAt: at,
      visibleTo: [c.uid, ...friendsOf(c.uid)], cheers: c.cheers ?? [], commentCount: c.comments?.length ?? 0,
    }
    ;(c.comments ?? []).forEach(([uid, text], i) => {
      data[`checkins/${c.id}/comments/demo-k${c.id}-${i}`] = {
        uid, userName: person(uid).displayName, userPhoto: '', text,
        createdAt: Timestamp.fromMillis(at.toMillis() + (i + 1) * 40 * 60000),
      }
    })
    const t = wineTotals.get(c.w.id) ?? { w: c.w, sum: 0, count: 0 }
    t.sum += c.rating / 2; t.count += 1
    wineTotals.set(c.w.id, t)
  }

  // Wines that have been logged get their own document, with the ratings totalled.
  for (const { w, sum, count } of wineTotals.values()) {
    const { id, ...rest } = w
    data[`wines/${id}`] = { ...rest, ratingSum: sum, ratingCount: count, createdBy: me, createdAt: created }
  }

  // Noor's cellar.
  const cellar: { w: Wine; vintage: number | null; quantity: number; store: string; price: number | null; daysAgo: number
    from: number | null; by: number | null; location: string; notes?: string; openedAt?: string }[] = [
    { w: wine('Château Musar Rouge', 'Château Musar'), vintage: 2016, quantity: 2, store: 'Wijnkoperij Platenburg', price: 42, daysAgo: 40,
      from: 2026, by: 2035, location: 'Wine rack, bottom row', notes: 'One for a special occasion, one to keep.' },
    { w: wine('Rioja Reserva', 'Muga'), vintage: 2019, quantity: 3, store: 'Gall & Gall', price: 24.99, daysAgo: 20,
      from: 2025, by: 2032, location: 'Wine rack' },
    { w: wine('Chablis La Pierrelée', 'La Chablisienne'), vintage: 2022, quantity: 1, store: 'Gall & Gall', price: 18.5, daysAgo: 10,
      from: null, by: 2027, location: 'Fridge', openedAt: isoDaysAgo(1) },
    { w: wine('Brut Rosé', 'Billecart-Salmon'), vintage: null, quantity: 1, store: 'Grapedistrict Hillegersberg', price: 69, daysAgo: 30,
      from: null, by: null, location: 'Cupboard', notes: 'For New Year’s Eve.' },
    { w: wine('Reserve Malbec', 'Trivento'), vintage: 2022, quantity: 4, store: 'Albert Heijn', price: 8.99, daysAgo: 7,
      from: null, by: 2026, location: 'Kitchen' },
    { w: wine('Rueda Verdejo', 'Marqués de Riscal'), vintage: 2024, quantity: 2, store: 'Jumbo', price: 9.49, daysAgo: 5,
      from: null, by: 2026, location: 'Fridge' },
  ]
  cellar.forEach((b, i) => {
    data[`users/${me}/cellar/demo-b${i}`] = {
      wineId: b.w.id, wine: snapOf(b.w), vintage: b.vintage, quantity: b.quantity, storeName: b.store, price: b.price,
      purchasedAt: isoDaysAgo(b.daysAgo), drinkFrom: b.from, drinkBy: b.by, location: b.location, notes: b.notes ?? '',
      openedAt: b.openedAt ?? null, createdAt: hoursAgo(b.daysAgo * 24),
    }
  })

  ;[wine('Costasera Amarone Classico', 'Masi'), wine('Koonunga Hill Shiraz Cabernet', 'Penfolds')].forEach((w, i) => {
    data[`users/${me}/wishlist/${w.id}`] = { wine: snapOf(w), createdAt: hoursAgo(24 * (3 + i * 5)) }
  })

  // Daan shares his cellar with friends.
  const daanBottle = wine('Tignanello', 'Antinori')
  data['users/demo-daan/cellar/demo-d0'] = {
    wineId: daanBottle.id, wine: snapOf(daanBottle), vintage: 2019, quantity: 1, storeName: 'Gall & Gall', price: 89,
    purchasedAt: isoDaysAgo(60), drinkFrom: 2027, drinkBy: 2040, location: 'Cellar', notes: '', openedAt: null, createdAt: hoursAgo(24 * 60),
  }

  return data
}
