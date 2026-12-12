import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'

import { authoritySignature, fetchReport, type Grade } from '@/features/qgrade/data-access/qgrade-api'

export interface WatchItem {
  mint: string
  symbol: string | null
  grade: Grade
  /** power:holder:address for every authority, sorted (see authoritySignature) */
  holders: string
  checkedAt?: string
}

export interface WatchChange {
  mint: string
  symbol: string | null
  kind: 'grade' | 'authority'
  before: string
  after: string
}

/** Free watchlist size; Seeker Genesis Token holders get an unlimited "Pro" list. */
export const FREE_WATCH_LIMIT = 3

const storage = createMMKV({ id: 'q-shield-watchlist' })
const KEY = 'watchlist:v1'

function load(): WatchItem[] {
  try {
    const raw = storage.getString(KEY)
    return raw ? (JSON.parse(raw) as WatchItem[]) : []
  } catch {
    return []
  }
}

export const $watchlist = atom<WatchItem[]>(load())
$watchlist.listen((v) => storage.set(KEY, JSON.stringify(v)))

export const useWatchlist = () => useStore($watchlist)

/** set when the connected wallet holds a Seeker Genesis Token (checked onchain, mainnet) */
export const $pro = atom(false)
export const usePro = () => useStore($pro)

export function addToWatchlist(item: WatchItem) {
  const list = $watchlist.get()
  if (list.some((w) => w.mint === item.mint)) return
  $watchlist.set([...list, { ...item, checkedAt: new Date().toISOString() }])
}

export function removeFromWatchlist(mint: string) {
  $watchlist.set($watchlist.get().filter((w) => w.mint !== mint))
}

/** Grade order from best to worst, for "dropped" vs "improved" wording. */
const ORDER: Grade[] = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'C', 'D']
export function describeChange(c: WatchChange): { title: string; body: string } {
  const name = c.symbol ?? `${c.mint.slice(0, 4)}…${c.mint.slice(-4)}`
  if (c.kind === 'grade') {
    const worse = ORDER.indexOf(c.after as Grade) > ORDER.indexOf(c.before as Grade)
    return {
      title: `${name}: grade ${worse ? 'dropped' : 'changed'} ${c.before} → ${c.after}`,
      body: worse
        ? 'Fewer keys now stand between an attacker and this token. Open Q-Shield to see why.'
        : 'Open Q-Shield to see what changed.',
    }
  }
  return {
    title: `${name}: authority changed`,
    body: 'Who can mint, freeze or upgrade this token is different from last time. Open Q-Shield to see the new holder.',
  }
}

/** Re-check every watched token against the Q-Grade API. Returns what changed and stores the new state. */
export async function checkWatchlist(signature = authoritySignature): Promise<WatchChange[]> {
  const list = $watchlist.get()
  const changes: WatchChange[] = []
  const next: WatchItem[] = []
  for (const w of list) {
    try {
      const r = await fetchReport(w.mint)
      const sig = signature(r)
      if (r.grade !== w.grade)
        changes.push({ mint: w.mint, symbol: w.symbol, kind: 'grade', before: w.grade, after: r.grade })
      if (sig !== w.holders)
        changes.push({ mint: w.mint, symbol: w.symbol, kind: 'authority', before: w.holders, after: sig })
      next.push({ ...w, grade: r.grade, holders: sig, checkedAt: new Date().toISOString() })
    } catch {
      next.push(w) // keep the old state; try again next time
    }
  }
  // keep any items added while we were checking
  const current = $watchlist.get()
  $watchlist.set(
    [...next, ...current.filter((c) => !next.some((n) => n.mint === c.mint))].filter((w) =>
      current.some((c) => c.mint === w.mint),
    ),
  )
  return changes
}
