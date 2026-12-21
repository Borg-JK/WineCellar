import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DEMO_TOUR_EVENT, DEMO_TOUR_KEY, leaveDemo, restartDemoTour } from '../lib/demo/mode'
import { cx } from '../lib/util'

/**
 * The guided tour of the "Take the tour" preview (src/lib/demo/mode.ts):
 * a visitor without an account is signed in as Noor, a sample member, and
 * this walks them through the feed, logging a wine, the cellar, explore,
 * friends and the profile, ending on "Create your account".
 *
 * Each step names its screen and either the part to highlight (a CSS
 * selector, so the screens themselves need no tour markup) or, for a whole
 * screen, `page`: the screen stays fully usable and the card waits at the
 * bottom. Hands-on steps let clicks through to the highlighted part and
 * nowhere else. When the app opens its own sheet (or the cork pops), the tour
 * steps aside until it's gone; wander off to another screen and it waits
 * behind a "Continue the tour" pill.
 * The step reached is kept in sessionStorage, so a reload carries on.
 */

interface Step {
  path: string
  /** CSS selector of the part to highlight; the first one on screen is used. */
  target?: string
  title: string
  body: string
  handsOn?: boolean
  /** A whole screen to try out: no spotlight, nothing blocked. */
  page?: boolean
  finale?: boolean
}

const STEPS: Step[] = [
  { path: '/', title: 'Welcome to WineCellar',
    body: 'This is Noor, a sample member, with three friends who log what they drink. Everything works, so try anything: nothing is saved, and it is gone when you close this tab.' },
  { path: '/', target: 'main article.card', handsOn: true, title: 'The feed',
    body: 'Your check-ins and your friends’, newest first: the wine, a score out of 10, notes, photos and where it was. Give one a cheers or leave a comment. Try it.' },
  { path: '/', target: 'nav a[aria-label="Log a wine"]', title: 'Log a wine',
    body: 'The round + is how you check in a wine. Let’s look.' },
  { path: '/log', page: true, title: 'Find the bottle',
    body: 'Search by wine, producer, grape or country: there are about 315 to start with, and anything friends add. Not there? Add it yourself in a few taps. Then give it a score, notes, flavours, photos and who you drank it with.' },
  { path: '/cellar', page: true, title: 'Your cellar',
    body: 'The bottles you have at home, with year, price, where they are and when to drink them. “Open a bottle” pops the cork and logs it; an opened bottle stays here until you say it is finished. Wishlist and Buy again are in the tabs at the top.' },
  { path: '/explore', page: true, title: 'Explore',
    body: 'The whole catalogue, plus producers and Rotterdam wine shops: see which wines were found where, and save one to your wishlist for your next shop.' },
  { path: '/friends', page: true, title: 'Friends',
    body: 'Find people by name or username, or share your invite link. Femke wants to be friends: accept, and you will see each other’s check-ins.' },
  { path: '/profile', page: true, title: 'Your profile',
    body: 'Every wine you have tasted, your taste profile and badges. You choose what friends see: your history, and whether they can see your cellar.' },
  { path: '/', finale: true, title: 'That’s WineCellar',
    body: 'Make an account to start your own log: email or Google. Or keep looking around Noor’s cellar first; the Preview button at the top brings this tour back.' },
]

function visibleTarget(selector: string): HTMLElement | null {
  try {
    return Array.from(document.querySelectorAll<HTMLElement>(selector)).find((el) => el.getClientRects().length > 0) ?? null
  } catch {
    return null
  }
}

function readStep(): number | null {
  try {
    const raw = window.sessionStorage.getItem(DEMO_TOUR_KEY)
    if (raw === null || raw === 'done') return null
    const n = Number(raw)
    return Number.isInteger(n) && n >= 0 && n < STEPS.length ? n : 0
  } catch {
    return null
  }
}
function writeStep(value: number | 'done') {
  try { window.sessionStorage.setItem(DEMO_TOUR_KEY, String(value)) } catch { /* ignore */ }
}

export function DemoTour() {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [i, setI] = useState<number | null>(() => readStep())
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [ready, setReady] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [hidden, setHidden] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const restart = () => {
      setI(readStep())
      if (window.location.pathname !== STEPS[0].path) nav(STEPS[0].path)
    }
    window.addEventListener(DEMO_TOUR_EVENT, restart)
    return () => window.removeEventListener(DEMO_TOUR_EVENT, restart)
  }, [nav])

  const step = i === null ? null : STEPS[i]
  const onPage = !!step && pathname === step.path

  const go = useCallback((n: number) => {
    writeStep(n)
    setI(n)
    if (STEPS[n].path !== window.location.pathname) nav(STEPS[n].path)
  }, [nav])
  const finish = useCallback(() => { writeStep('done'); setI(null) }, [])

  // Find the part to show once the screen has rendered it.
  useEffect(() => {
    setHidden(false)
    setReady(false)
    setRect(null)
    if (!step || !onPage) return undefined
    if (!step.target) { setReady(true); return undefined }
    let tries = 0
    const id = window.setInterval(() => {
      const el = visibleTarget(step.target!)
      if (el || ++tries > 20) {
        window.clearInterval(id)
        el?.scrollIntoView({ block: 'nearest' })
        setReady(true)
      }
    }, 120)
    return () => window.clearInterval(id)
  }, [step, onPage])

  useLayoutEffect(() => {
    if (!step?.target || !ready) return undefined
    const measure = () => {
      const r = visibleTarget(step.target!)?.getBoundingClientRect() ?? null
      setRect((p) => (p && r && p.top === r.top && p.left === r.left && p.width === r.width && p.height === r.height ? p : r))
    }
    measure()
    const id = window.setInterval(measure, 250)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [step, ready])

  // Step aside while one of the app's sheets is open, or the cork is popping.
  useEffect(() => {
    if (!step?.handsOn && !step?.page) { setBlocked(false); return undefined }
    const check = () => setBlocked(Boolean(document.querySelector('[aria-modal="true"]:not([data-demo-tour]), .fixed[role="status"]')))
    check()
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [step])

  // On a whole-screen step the card sits over the bottom of the page: give the
  // page room to scroll its last rows clear of it.
  useLayoutEffect(() => {
    const main = document.querySelector('main')
    if (!main || !step?.page || !onPage || !ready || hidden || blocked || !cardRef.current) return undefined
    const before = main.style.paddingBottom
    main.style.paddingBottom = `${cardRef.current.offsetHeight + 16}px`
    return () => { main.style.paddingBottom = before }
  }, [step, onPage, ready, hidden, blocked])

  useEffect(() => {
    if (ready && onPage && !step?.handsOn && !step?.page) cardRef.current?.focus({ preventScroll: true })
  }, [ready, onPage, step])

  useEffect(() => {
    if (i === null || !onPage) return undefined
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable]') || blocked) return
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight' && i < STEPS.length - 1) go(i + 1)
      else if (e.key === 'ArrowLeft' && i > 0) go(i - 1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [i, onPage, blocked, go, finish])

  if (i === null || !step) return null

  // Wandered off mid-tour, or put the card away: wait, with a way back.
  if (!onPage || hidden) {
    if (blocked) return null
    return (
      <button type="button" onClick={() => (onPage ? setHidden(false) : nav(step.path))}
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[60] -translate-x-1/2 cursor-pointer whitespace-nowrap rounded-full bg-wine-700 px-4 py-2.5 text-sm font-semibold text-cream shadow-lg shadow-wine-900/30">
        {onPage ? 'Show the tour' : 'Continue the tour'} · {i + 1} of {STEPS.length - 1}
      </button>
    )
  }
  if (!ready || blocked) return null

  const PAD = 6
  const hole = rect && { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
  const W = Math.min(380, window.innerWidth - 24)
  const H = 240
  let cardStyle: CSSProperties | undefined
  if (hole) {
    const vh = window.innerHeight
    const left = Math.min(Math.max(12, hole.left + hole.width / 2 - W / 2), window.innerWidth - W - 12)
    if (hole.top + hole.height + 12 + H < vh) cardStyle = { top: hole.top + hole.height + 12, left, width: W }
    // Above the part: anchored by its bottom edge (the fade-in animation owns transform).
    else if (hole.top - 12 - H > 0) cardStyle = { bottom: vh - hole.top + 12, left, width: W }
  }
  const docked = (hole && !cardStyle) || step.page
  const handsOn = Boolean(step.handsOn && hole)
  const last = STEPS.length - 1

  return (
    <div className={cx('fixed inset-0 z-[60]', (handsOn || step.page) && 'pointer-events-none')} role="dialog" aria-modal={!step.page} aria-labelledby="demo-tour-title" data-demo-tour="">
      {step.page ? null : hole ? (
        <div aria-hidden="true" className="pointer-events-none fixed rounded-2xl transition-all duration-200 motion-reduce:transition-none"
          style={{ ...hole, boxShadow: '0 0 0 9999px rgba(46, 11, 20, 0.5), 0 0 0 3px var(--color-cream)' }} />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-wine-900/50" />
      )}
      {handsOn && hole && (
        <>
          <div className="pointer-events-auto fixed" style={{ top: 0, left: 0, right: 0, height: Math.max(0, hole.top) }} />
          <div className="pointer-events-auto fixed" style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
          <div className="pointer-events-auto fixed" style={{ top: hole.top, left: 0, width: Math.max(0, hole.left), height: hole.height }} />
          <div className="pointer-events-auto fixed" style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
        </>
      )}
      <div
        key={i}
        ref={cardRef}
        tabIndex={-1}
        style={cardStyle}
        className={cx(
          'fade-in pointer-events-auto fixed rounded-3xl bg-cream p-5 shadow-2xl outline-none',
          !cardStyle && 'left-1/2 w-[min(380px,calc(100vw-24px))] -translate-x-1/2',
          step.page ? 'ring-1 ring-wine-100 md:left-auto md:right-6 md:translate-x-0' : !hole && 'top-1/2 -translate-y-1/2',
          docked && 'bottom-[calc(5.5rem+env(safe-area-inset-bottom))]',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-wine-600">{step.finale ? 'Preview' : `${i + 1} of ${last}`}</p>
          {step.page && <button type="button" className="-my-1 cursor-pointer text-sm font-semibold text-ink/50" onClick={() => setHidden(true)}>Hide</button>}
        </div>
        <h2 id="demo-tour-title" className="mt-1 text-xl font-semibold leading-tight">{step.title}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink/70">{step.body}</p>
        <div className="mt-4 flex items-center gap-2">
          {step.finale ? (
            <div className="flex w-full flex-col gap-2">
              <button type="button" className="btn btn-primary w-full" onClick={() => leaveDemo(true)}>Create your account</button>
              <button type="button" className="btn btn-outline w-full" onClick={finish}>Keep exploring</button>
              <button type="button" className="mt-1 cursor-pointer text-sm font-semibold text-ink/50" onClick={() => go(i - 1)}>Back</button>
            </div>
          ) : (
            <>
              <button type="button" className="cursor-pointer text-sm font-semibold text-ink/50" onClick={finish}>Explore on my own</button>
              <span className="flex-1" />
              {i > 0 && <button type="button" className="btn btn-outline !px-3 !py-2 text-sm" onClick={() => go(i - 1)}>Back</button>}
              <button type="button" className="btn btn-primary !px-4 !py-2 text-sm" onClick={() => go(i + 1)}>{i === 0 ? 'Show me' : 'Next'}</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** The preview's badge in the header: sample data, restart the tour, make an account. */
export function DemoBadge() {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="cursor-pointer rounded-full bg-gold/15 px-3 py-1.5 text-sm font-semibold text-[#7a5a1f]">
        Preview
      </button>
      {open && (
        <div className="fade-in absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl bg-white p-4 shadow-xl ring-1 ring-sand">
          <p className="text-sm text-ink/70">You’re looking at sample data. Nothing you change is saved.</p>
          <div className="mt-3 flex flex-col gap-2">
            <button type="button" className="btn btn-outline w-full !py-2 text-sm" onClick={() => { setOpen(false); restartDemoTour() }}>Restart tour</button>
            <button type="button" className="btn btn-primary w-full !py-2 text-sm" onClick={() => leaveDemo(true)}>Create your account</button>
          </div>
        </div>
      )}
    </div>
  )
}
