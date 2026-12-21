/** Getting WineCellar onto a phone's home screen: platform, whether it's already installed, and Android's install prompt. */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

// Chrome on Android (and desktop) offers its own install dialog; keep the event so a button can open it later.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    listeners.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()) })
}

export const canPromptInstall = () => !!deferred
export const onInstallChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

/** Opens Android's install dialog. Returns true when the person installed it. */
export async function promptInstall() {
  if (!deferred) return false
  const e = deferred
  deferred = null
  await e.prompt()
  const { outcome } = await e.userChoice
  listeners.forEach((f) => f())
  return outcome === 'accepted'
}

/** Opened from the home-screen icon rather than in a browser tab. */
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export type Platform = 'iphone' | 'android' | 'other'
export function platform(): Platform {
  const ua = navigator.userAgent
  // iPads report themselves as Macs; a touch screen gives them away.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  if (/Android/.test(ua)) return 'android'
  return 'other'
}

/** Chrome, Edge or Firefox on an iPhone, as opposed to Safari. */
export const isIosOtherBrowser = () => /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)

// "I've done this" is remembered per device, since installing is per device too.
const KEY = 'install-card-dismissed'
export const installCardDismissed = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
export const dismissInstallCard = () => { try { localStorage.setItem(KEY, '1') } catch { /* private mode: shows again next time */ } }
