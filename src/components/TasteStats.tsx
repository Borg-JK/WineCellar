import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Group, RatedWine, Stats } from '../lib/stats'
import type { WineType } from '../lib/types'
import { euro, fmtScore, TYPE_COLOUR } from '../lib/util'
import { Score } from './ui'

const avgText = (avg: number | null) => (avg == null ? '–' : fmtScore(avg))
const monthLong = (m: string) => new Date(`${m}-15`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const monthShort = (m: string) => new Date(`${m}-15`).toLocaleDateString('en-GB', { month: 'narrow' })

/** The Taste tab of a profile: what someone drinks, what they rate highest, and (your own) what it cost. */
export function TasteStats({ stats, isMe }: { stats: Stats; isMe: boolean }) {
  const ratedTypes = stats.byType.filter((g) => g.avg != null).sort((a, b) => b.avg! - a.avg!)
  const favType = ratedTypes[0] ?? stats.byType[0]
  const bestCountry = stats.countries.find((g) => g.avg != null)
  const maxType = Math.max(1, ...stats.byType.map((g) => g.count))
  const { money } = stats

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        {favType && <Fact label="Favourite type" value={<span className="capitalize">{favType.key}</span>}
          sub={favType.avg != null ? `avg ${fmtScore(favType.avg)} · ${favType.count}×` : `${favType.count}×, most drunk`} />}
        {bestCountry && <Fact label="Best country" value={bestCountry.key} sub={`avg ${fmtScore(bestCountry.avg!)} · ${bestCountry.count}×`} />}
        <Fact label="Would buy again" value={`${stats.buyAgainPct}%`} sub="of check-ins" />
        <Fact label="Bottles" value={String(stats.bottles)} sub={`${stats.glasses} by the glass`} />
      </div>

      {stats.topWines.length > 0 && (
        <Card title="Top wines" sub={isMe ? 'Your average score for each wine' : 'Their average score for each wine'}>
          <ol className="space-y-2">
            {stats.topWines.map((w, i) => <WineLine key={w.wineId} w={w} rank={i + 1} />)}
          </ol>
          {stats.lowestWine && (
            <p className="mt-3 border-t border-sand pt-3 text-sm text-ink/60">
              Least favourite: <WineLink w={stats.lowestWine} /> <Score value={stats.lowestWine.rating} size="sm" />
            </p>
          )}
        </Card>
      )}

      <Card title="By type" sub="How often, your average score, and your best of each">
        <ul className="space-y-3">
          {stats.byType.map((g) => (
            <li key={g.key} className="text-sm">
              <div className="flex items-center gap-3">
                <span className="w-20 capitalize">{g.key}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full" style={{ width: `${(g.count / maxType) * 100}%`, background: TYPE_COLOUR[g.key as WineType] }} />
                </div>
                <span className="w-6 text-right tabular-nums text-ink/60">{g.count}</span>
                <span className="w-14 text-right tabular-nums"><span className="text-xs text-ink/45">avg </span>{avgText(g.avg)}</span>
              </div>
              {g.best && (
                <p className="mt-1 truncate pl-[5.75rem] text-xs text-ink/55">
                  Best: <WineLink w={g.best} /> · {fmtScore(g.best.rating)}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <GroupTable title="Countries" groups={stats.countries} />
        <GroupTable title="Grapes" groups={stats.grapes} />
        {stats.regions.length >= 2 && <GroupTable title="Regions" groups={stats.regions} />}
        <GroupTable title="Stores" sub="Bottles bought, most first" groups={stats.stores} />
      </div>

      {stats.flavours.length > 0 && (
        <Card title="Flavours you pick">
          <div className="flex flex-wrap gap-1.5">
            {stats.flavours.map(([t, n]) => (
              <span key={t} className="chip !cursor-default !px-2.5 !py-1 !text-[13px]">{t}<span className="ml-1.5 tabular-nums text-ink/45">{n}</span></span>
            ))}
          </div>
        </Card>
      )}

      {(stats.occasions.length + stats.pairings.length + stats.company.length) > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <CountList title="Occasions" rows={stats.occasions} />
          <CountList title="Paired with" rows={stats.pairings} />
          <CountList title="Drank with" rows={stats.company} />
        </div>
      )}

      <MonthChart months={stats.months} />

      {isMe && stats.spent > 0 && (
        <Card title="Money" sub="Only you see this">
          <div className="flex justify-around gap-2 text-center">
            <Money label="spent in total" value={euro(stats.spent)} />
            {money.avgBottle != null && <Money label="avg bottle" value={euro(money.avgBottle)} />}
            {money.avgGlass != null && <Money label="avg glass" value={euro(money.avgGlass)} />}
          </div>
          <div className="mt-3 space-y-1.5 border-t border-sand pt-3 text-sm">
            {money.priciest && (
              <p className="text-ink/60">Priciest bottle: <Link to={`/wines/${money.priciest.c.wineId}`} className="font-medium text-ink">{money.priciest.c.wine.producer} {money.priciest.c.wine.name}</Link> · {euro(money.priciest.price)}</p>
            )}
            {money.bestValue && (
              <p className="text-ink/60">Best value: <Link to={`/wines/${money.bestValue.c.wineId}`} className="font-medium text-ink">{money.bestValue.c.wine.producer} {money.bestValue.c.wine.name}</Link> · {fmtScore(money.bestValue.c.rating)} for {euro(money.bestValue.price)}, at or under your average bottle</p>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}

function Card({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {sub && <p className="mb-3 text-xs text-ink/50">{sub}</p>}
      {!sub && <div className="mb-2" />}
      {children}
    </section>
  )
}

function Fact({ label, value, sub }: { label: string; value: ReactNode; sub: string }) {
  return (
    <div className="card p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">{label}</p>
      <p className="mt-1 truncate font-display text-lg font-semibold leading-tight text-wine-800">{value}</p>
      <p className="mt-0.5 text-xs text-ink/55">{sub}</p>
    </div>
  )
}

function WineLink({ w }: { w: RatedWine }) {
  return <Link to={`/wines/${w.wineId}`} className="font-medium text-ink">{w.wine.producer} {w.wine.name}</Link>
}

function WineLine({ w, rank }: { w: RatedWine; rank: number }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <span className="w-4 text-right tabular-nums text-ink/40">{rank}</span>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TYPE_COLOUR[w.wine.type] }} aria-hidden />
      <Link to={`/wines/${w.wineId}`} className="min-w-0 flex-1">
        <span className="block truncate font-medium">{w.wine.name}</span>
        <span className="block truncate text-xs text-ink/50">{w.wine.producer}{w.count > 1 ? ` · ${w.count} times` : ''}</span>
      </Link>
      <Score value={w.rating} size="sm" />
    </li>
  )
}

/** Name, how often, average score: best rated first, with that slice's best wine underneath. */
function GroupTable({ title, sub = 'Best rated first', groups }: { title: string; sub?: string; groups: Group[] }) {
  if (groups.length === 0) return null
  return (
    <Card title={title} sub={sub}>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-ink/40">
            <th className="pb-1 text-left font-semibold"></th>
            <th className="w-8 pb-1 text-right font-semibold">×</th>
            <th className="w-12 pb-1 text-right font-semibold">avg</th>
          </tr>
        </thead>
        <tbody>
          {groups.slice(0, 8).map((g) => (
            <tr key={g.key} className="align-top">
              <td className="max-w-0 py-1 pr-2">
                <span className="block truncate">{g.key}</span>
                {g.best && <span className="block truncate text-xs text-ink/45">{g.best.wine.name}</span>}
              </td>
              <td className="py-1 text-right tabular-nums text-ink/55">{g.count}</td>
              <td className="py-1 text-right font-semibold tabular-nums">{avgText(g.avg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {groups.length > 8 && <p className="mt-1 text-xs text-ink/45">and {groups.length - 8} more</p>}
    </Card>
  )
}

function CountList({ title, rows }: { title: string; rows: [string, number][] }) {
  if (rows.length === 0) return null
  return (
    <Card title={title}>
      <ol className="space-y-1 text-sm">
        {rows.map(([k, n]) => <li key={k} className="flex justify-between gap-2"><span className="truncate">{k}</span><span className="tabular-nums text-ink/50">{n}</span></li>)}
      </ol>
    </Card>
  )
}

function Money({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-lg font-semibold tabular-nums text-wine-800">{value}</p>
      <p className="text-xs text-ink/55">{label}</p>
    </div>
  )
}

/** Check-ins per month over the last year; hover or tap a bar for its average score. */
function MonthChart({ months }: { months: Stats['months'] }) {
  const max = Math.max(1, ...months.map((m) => m.count))
  if (months.every((m) => m.count === 0)) return null
  const first = months[0].month, last = months[months.length - 1].month
  return (
    <Card title="Month by month" sub={`Check-ins from ${monthLong(first)} to ${monthLong(last)}`}>
      <div className="flex h-32 items-end gap-1.5" role="img"
        aria-label={months.filter((m) => m.count).map((m) => `${monthLong(m.month)}: ${m.count}`).join(', ')}>
        {months.map((m) => {
          const tip = `${monthLong(m.month)}: ${m.count} check-in${m.count === 1 ? '' : 's'}${m.avg != null ? `, avg ${fmtScore(m.avg)}` : ''}`
          return (
            <div key={m.month} title={tip} className="flex h-full flex-1 flex-col items-center justify-end">
              {m.count > 0 && <span className="mb-1 text-[11px] tabular-nums text-ink/60">{m.count}</span>}
              <div className="w-full rounded-t bg-wine-700" style={{ height: m.count ? Math.max(4, (m.count / max) * 80) : 0 }} />
              <div className="h-px w-full bg-sand" />
              <span className="mt-1 text-[11px] text-ink/45">{monthShort(m.month)}</span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
