import { useEffect, useState, type ReactNode } from 'react'
import { Check, Download, EllipsisVertical, Share, Smartphone, SquarePlus, X } from 'lucide-react'
import {
  canPromptInstall, dismissInstallCard, installCardDismissed, isIosOtherBrowser, isStandalone,
  onInstallChange, platform, promptInstall, type Platform,
} from '../lib/install'
import { cx } from '../lib/util'
import { isDemo } from '../lib/demo/mode'

const Key = ({ children }: { children: ReactNode }) => (
  <span className="mx-0.5 inline-flex translate-y-[3px] items-center gap-1 rounded-md bg-sand px-1.5 py-0.5 text-[13px] font-semibold text-ink/80">{children}</span>
)

/** Step-by-step: put WineCellar on your home screen, for iPhone or Android (starts on the phone you're holding). */
export function InstallSteps() {
  const here = platform()
  const [tab, setTab] = useState<Exclude<Platform, 'other'>>(here === 'android' ? 'android' : 'iphone')
  const [canPrompt, setCanPrompt] = useState(canPromptInstall())
  useEffect(() => onInstallChange(() => setCanPrompt(canPromptInstall())), [])

  if (isStandalone()) {
    return <p className="flex items-center gap-2 rounded-xl bg-green-50 px-3.5 py-3 text-sm text-green-800"><Check size={16} /> You're already using WineCellar from your home screen.</p>
  }

  return (
    <div className="space-y-3">
      {here === 'other' && (
        <p className="text-sm text-ink/65">Open <b className="text-ink">{window.location.host}</b> on your phone, then:</p>
      )}
      <div className="flex rounded-full bg-sand p-1" role="tablist" aria-label="Your phone">
        {([['iphone', 'iPhone'], ['android', 'Android']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cx('flex-1 cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold transition-colors', tab === id ? 'bg-white text-wine-800 shadow-sm' : 'text-ink/55')}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'iphone' ? (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-wine-700">
          <li>Open the app in <b>Safari</b>{here === 'iphone' && isIosOtherBrowser() ? ' (or stay in this browser: it works the same on recent iPhones)' : ''}.</li>
          <li>Tap the share button <Key><Share size={14} /> Share</Key>{' '}at the bottom of Safari, or next to the address bar in Chrome.</li>
          <li>Scroll down and tap <Key><SquarePlus size={14} /> Add to Home Screen</Key>.</li>
          <li>Tap <b>Add</b>. WineCellar now opens from its own icon, full screen, like any other app.</li>
        </ol>
      ) : (
        <div className="space-y-2.5">
          {canPrompt && here === 'android' && (
            <button type="button" className="btn btn-primary w-full" onClick={() => promptInstall()}><Download size={17} /> Install WineCellar</button>
          )}
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-wine-700">
            <li>Open the app in <b>Chrome</b>.</li>
            <li>Tap the menu <Key><EllipsisVertical size={14} /></Key>{' '}at the top right.</li>
            <li>Tap <Key>Install app</Key>{' '}or <Key>Add to Home screen</Key>.</li>
            <li>Confirm. WineCellar now opens from its own icon, like any other app.</li>
          </ol>
        </div>
      )}
      <p className="text-xs text-ink/50">Nothing to download from an app store. You stay signed in, and updates arrive by themselves.</p>
    </div>
  )
}

/** Card on top of the feed until you install the app or tap "I've done this". Hidden when opened from the home screen. */
export function InstallCard() {
  // Not in the preview: the sample account isn't one to keep on a phone.
  const [hidden, setHidden] = useState(() => isDemo() || isStandalone() || installCardDismissed())
  const [open, setOpen] = useState(false)
  if (hidden) return null
  const close = () => { dismissInstallCard(); setHidden(true) }
  return (
    <section className="card relative p-4" aria-label="Get WineCellar on your phone">
      <button type="button" aria-label="Hide" onClick={close} className="absolute right-2 top-2 cursor-pointer rounded-full p-1.5 text-ink/40 hover:bg-sand"><X size={18} /></button>
      <div className="flex items-start gap-3 pr-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-wine-50 text-wine-700"><Smartphone size={20} /></span>
        <div className="min-w-0">
          <h2 className="font-sans text-base font-semibold">Get WineCellar on your phone</h2>
          <p className="mt-0.5 text-sm text-ink/60">Add it to your home screen and it opens like a normal app, full screen.</p>
        </div>
      </div>
      {open && <div className="mt-4"><InstallSteps /></div>}
      <div className="mt-3 flex gap-2">
        {!open && <button type="button" className="btn btn-soft flex-1" onClick={() => setOpen(true)}>Show me how</button>}
        <button type="button" className={cx('btn btn-ghost', open && 'flex-1')} onClick={close}><Check size={16} /> I've done this</button>
      </div>
    </section>
  )
}
