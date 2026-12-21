import type { User } from 'firebase/auth'
import { configureDemoStore, resetDemoStore } from './demoFirestore'
import { buildDemoData } from './seed'

/**
 * The "Take the tour" preview. A visitor without an account clicks Take the
 * tour on the sign-in screen and is signed in as Noor, a sample member with
 * friends, check-ins and a cellar (./seed.ts). It lives only in this browser
 * tab: src/lib/firestore.ts sends every read and write to ./demoFirestore.js
 * instead of Firebase, and photos stay in the browser (src/lib/images.ts).
 * components/DemoTour.tsx walks through the app. "Create your account", or
 * logging out, clears it all.
 */
const FLAG = 'winecellar-demo'
export const DEMO_TOUR_KEY = 'winecellar-demo-tour'
export const DEMO_TOUR_EVENT = 'winecellar-demo-tour-restart'
export const DEMO_UID = 'demo-noor'
export const DEMO_USER = { uid: DEMO_UID, email: 'noor@example.com', displayName: 'Noor', photoURL: null, isAnonymous: false } as unknown as User

configureDemoStore({ storageKey: 'winecellar-demo-data', seed: () => buildDemoData(DEMO_UID) })

let cached: boolean | null = null
export function isDemo(): boolean {
  if (cached === null) {
    try { cached = window.sessionStorage.getItem(FLAG) === '1' } catch { cached = false }
  }
  return cached
}

/** A full page load, so the app starts over signed in to the sample account. */
export function startDemo() {
  try {
    window.sessionStorage.setItem(FLAG, '1')
    window.sessionStorage.setItem(DEMO_TOUR_KEY, '0')
  } catch { /* private mode: the preview still opens, without surviving a reload */ }
  resetDemoStore()
  window.location.assign('/')
}

/** Back to the sign-in screen (or sign-up), with nothing of the preview left behind. */
export function leaveDemo(signUp = false) {
  try {
    window.sessionStorage.removeItem(FLAG)
    window.sessionStorage.removeItem(DEMO_TOUR_KEY)
  } catch { /* ignore */ }
  resetDemoStore()
  window.location.assign(signUp ? '/?signup' : '/')
}

export function restartDemoTour() {
  try { window.sessionStorage.setItem(DEMO_TOUR_KEY, '0') } catch { /* ignore */ }
  window.dispatchEvent(new Event(DEMO_TOUR_EVENT))
}
