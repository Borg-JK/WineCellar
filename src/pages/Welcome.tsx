import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Compass, Plus, Smartphone, UserRound, Users, Warehouse, Wine as WineIcon } from 'lucide-react'
import { updateProfileDoc } from '../lib/db'
import { cx } from '../lib/util'
import { useMe } from '../state/AppContext'
import { InstallSteps } from '../components/InstallGuide'

interface Step { icon: ReactNode; title: string; intro: string; points?: ReactNode[]; body?: ReactNode }

const STEPS: Step[] = [
  {
    icon: <WineIcon size={30} />,
    title: 'Welcome to WineCellar',
    intro: 'A wine log for you and your friends. Here is the short tour; it takes a minute.',
    points: [
      <>Check in the wines you drink, with a score and a photo.</>,
      <>See what your friends are drinking.</>,
      <>Keep track of the bottles you have at home.</>,
      <>No ads, and only friends see your check-ins.</>,
    ],
  },
  {
    icon: <Plus size={30} />,
    title: 'Log a wine',
    intro: 'Tap the round + at the bottom of the screen.',
    points: [
      <>Search for the wine. Not there? Tap <b>Add a new wine yourself</b> right under the search box.</>,
      <>Slide to a <b>score out of 10</b>; the − and + buttons fine-tune it in quarters.</>,
      <><b>Bottle photos</b> show the label: your newest one becomes the wine's picture for everyone. <b>Moment photos</b> (the table, the view) stay on your check-in.</>,
      <>Add notes, flavours, food, where and with whom. Tick <b>Only me</b> to keep a check-in out of friends' feeds.</>,
      <>Made a mistake? Tap the pencil on your check-in to change it.</>,
    ],
  },
  {
    icon: <Users size={30} />,
    title: 'Friends and the feed',
    intro: 'The feed shows your check-ins and your friends\'.',
    points: [
      <>Tap <b>Friends</b> at the top to find people by name or username, or share your invite link.</>,
      <>Give a check-in a cheers or leave a comment.</>,
      <>Tap someone's name or photo to see their profile.</>,
    ],
  },
  {
    icon: <Warehouse size={30} />,
    title: 'Your cellar',
    intro: 'The bottles you have at home, under the Cellar tab.',
    points: [
      <><b>Add a bottle</b> with its year, price, where you keep it and when to drink it.</>,
      <><b>Open a bottle</b> pops the cork and takes you to the check-in. Say whether you <b>finished it</b> or there is <b>some left</b>: an open bottle stays in your cellar until you tap <b>Finished</b>.</>,
      <>Opened one without logging it? Tap <b>Already open?</b> on that bottle.</>,
      <>Tap Red, White, Rosé or Bubbles to see one type at a time. On a big screen you can switch to columns.</>,
      <>Also here: your <b>Wishlist</b> and a <b>Buy again</b> list of wines you loved.</>,
    ],
  },
  {
    icon: <Compass size={30} />,
    title: 'Explore wines',
    intro: 'Browse the catalogue, producers and wine shops.',
    points: [
      <>Wines anyone adds show up in everyone's search.</>,
      <>Details not right? Tap <b>Edit details</b>. A wine someone else added is saved as your own version, so the original stays.</>,
      <>Save a wine to your wishlist for your next shop.</>,
    ],
  },
  {
    icon: <UserRound size={30} />,
    title: 'Your profile',
    intro: 'Every wine you have tasted, your taste profile and badges.',
    points: [
      <>Under <b>Edit profile</b> you choose what friends see: your history (on to start with) and your cellar (off to start with; prices and notes always stay private).</>,
      <>You can open this tour again from your profile.</>,
    ],
  },
  {
    icon: <Smartphone size={30} />,
    title: 'Put it on your phone',
    intro: 'WineCellar works best from your home screen, like a normal app.',
    body: <InstallSteps />,
  },
]

/** Route /welcome: the tour for new members. Shown once automatically; open it again from your profile. */
export function Welcome() {
  const me = useMe()
  const nav = useNavigate()
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  // Count it as seen as soon as it opens, so leaving halfway doesn't bring it back.
  useEffect(() => {
    if (!me.guideSeen) updateProfileDoc(me.id, { guideSeen: true }).catch((e) => console.warn('[guide]', e.message))
  }, [me.id, me.guideSeen])

  const done = () => nav('/', { replace: true })

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
          {STEPS.map((_, j) => (
            <button key={j} type="button" aria-label={`Go to step ${j + 1}`} onClick={() => setI(j)}
              className={cx('h-1.5 cursor-pointer rounded-full transition-[width,background-color] duration-200', j === i ? 'w-6 bg-wine-700' : 'w-1.5 bg-wine-200')} />
          ))}
        </div>
        {!last && <button type="button" className="text-sm font-semibold text-ink/50" onClick={done}>Skip</button>}
      </div>

      <div key={i} className="fade-in flex-1 pt-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-wine-50 text-wine-700">{step.icon}</span>
        <h1 className="mt-5 text-3xl font-semibold leading-tight">{step.title}</h1>
        <p className="mt-2 text-ink/65">{step.intro}</p>
        {step.points && (
          <ul className="mt-5 space-y-3">
            {step.points.map((p, j) => (
              <li key={j} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-wine-400" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
        {step.body && <div className="mt-5">{step.body}</div>}
      </div>

      <div className="mt-8 flex gap-2">
        {i > 0 && <button type="button" className="btn btn-outline" onClick={() => setI(i - 1)} aria-label="Back"><ChevronLeft size={18} /></button>}
        <button type="button" className="btn btn-primary flex-1 !py-3" onClick={() => (last ? done() : setI(i + 1))}>
          {last ? 'Start using WineCellar' : <>Next <ChevronRight size={18} /></>}
        </button>
      </div>
    </div>
  )
}
