// Q-Shield never talks to CoinGecko directly: every market or security number comes through the Q-Grade
// backend (https://q-grade.vercel.app), which holds the API key server-side. No key ships in the APK.

export const QGRADE_API = (process.env.EXPO_PUBLIC_QGRADE_API ?? 'https://q-grade.vercel.app').replace(/\/$/, '')

export type Grade = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'B' | 'C' | 'D' | 'NR'
export type Level = 'good' | 'watch' | 'bad' | 'nr'

export interface ReportFactor {
  id: 'authority' | 'value_at_risk' | 'holder_keys' | 'concentration' | 'migration' | 'pq_backup' | 'liquidity'
  label: string
  level: Level
  value: number | string | null
  unit: 'keys' | 'usd' | 'percent' | 'count' | 'text'
  explanation: string
  evidence: string[]
}

export interface ExposureReport {
  asset: string
  assetType: 'token' | 'program'
  symbol: string | null
  name: string | null
  imageUrl: string | null
  generatedAt: string
  ratedAt: string | null
  grade: Grade
  keysToCompromise: number | null
  market: { exposedValueUsd: number | null; valueAtRiskUsd: number | null; liquidityUsd: number | null }
  security: {
    cgMintAuthority: string | null
    cgFreezeAuthority: string | null
    gtScore: number | null
    honeypot: string | null
    holderCount: number | null
    top10Percent: number | null
    categories: string[]
    crossCheck: string[]
  }
  authorities: {
    power: 'mint' | 'freeze' | 'upgrade' | 'permanent_delegate'
    reason: string
    holder: string
    address: string | null
    keysToCompromise: number | null
    threshold?: number
    members?: number
    rotation: 'nothing_to_steal' | 'smart_account' | 'multisig' | 'program' | 'bare_key' | 'unknown'
    pqBackup: boolean
  }[]
  holders: { keypairPercent: number | null; programPercent: number | null }
  factors: ReportFactor[]
  summary: string
  disclaimer: string
  attribution: string
}

export interface WalletHolding {
  mint: string
  symbol: string | null
  name: string | null
  imageUrl: string | null
  amount: number
  valueUsd: number | null
  grade: Grade
  atRiskShare: number | null
  valueAtRiskUsd: number | null
  ratedFrom: 'snapshot' | 'live' | 'native' | 'unrated'
}

export interface WalletReport {
  address: string
  holdings: WalletHolding[]
  totalValueUsd: number
  valueAtRiskUsd: number
  unratedValueUsd: number
  droppedDust: number
  skippedMints: number
  attribution: string
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/** Accepts a bare address, a solana: URI, or a Q-Grade / explorer / Solscan link, and returns the address. */
export function extractAddress(input: string): string | null {
  const s = input.trim()
  if (BASE58.test(s)) return s
  const m = s.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g)
  return m?.find((x) => BASE58.test(x)) ?? null
}

/** An answer from the API (4xx/5xx with a message): retrying won't change it. */
class ApiError extends Error {}

async function getJsonOnce<T>(path: string, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${QGRADE_API}${path}`, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null
    if (!res.ok || !body)
      throw new ApiError(body?.error ?? `Q-Grade answered with HTTP ${res.status}. Try again shortly.`)
    return body
  } finally {
    clearTimeout(t)
  }
}

/**
 * GET with one automatic retry on network failure. Mobile networks drop requests (captive Wi-Fi, hotspots,
 * VPNs); the raw fetch errors ("Fetch request has been canceled") mean nothing to a user, so map them.
 */
async function getJson<T>(path: string, timeoutMs = 45_000): Promise<T> {
  let last: unknown
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await getJsonOnce<T>(path, timeoutMs)
    } catch (e) {
      if (e instanceof ApiError) throw e
      last = e
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1200))
    }
  }
  const msg = last instanceof Error ? `${last.name} ${last.message}` : ''
  if (/abort|cancel|timed? ?out/i.test(msg))
    throw new Error('Q-Grade took too long to answer. Your connection may be slow; try again.')
  throw new Error("Couldn't reach Q-Grade. Check your internet connection and try again.")
}

/** what the watchlist compares later: which powers exist and who holds them */
export function authoritySignature(r: Pick<ExposureReport, 'authorities'>): string {
  return r.authorities
    .map((a) => `${a.power}:${a.holder}:${a.address ?? '-'}`)
    .sort()
    .join('|')
}

export interface IndexAsset {
  mint: string
  symbol: string | null
  name: string | null
  imageUrl: string | null
  grade: Grade
  keysToCompromise: number | null
  worstPower: string | null
  marketCapUsd: number | null
  valueAtRiskUsd: number | null
}

export interface IndexSummary {
  generatedAt: string
  registryDeadline: string
  totals: {
    assets: number
    rated: number
    notRated: number
    singleKey: number
    exposedValueUsd: number
    valueAtRiskUsd: number
    byGrade: Record<Grade, number>
  }
  exposed: IndexAsset[]
  shared: IndexAsset[]
  safest: IndexAsset[]
  attribution: string
}

export const fetchIndex = () => getJson<IndexSummary>('/api/v1/index', 20_000)
export const fetchReport = (mint: string) => getJson<ExposureReport>(`/api/v1/report/${mint}`)
export const fetchWallet = (address: string) => getJson<WalletReport>(`/api/v1/wallet/${address}`, 90_000)

export function usd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return 'NR'
  const a = Math.abs(v)
  if (a >= 1e12) return `$${(v / 1e12).toFixed(2)}T`
  if (a >= 1e9) return `$${(v / 1e9).toFixed(2)}B`
  if (a >= 1e6) return `$${(v / 1e6).toFixed(2)}M`
  if (a >= 1e3) return `$${(v / 1e3).toFixed(1)}K`
  return `$${v.toFixed(2)}`
}

export const GRADE_COLOR: Record<Level, string> = { good: '#3cae9a', watch: '#c4962f', bad: '#e85a71', nr: '#8c8475' }
export function gradeLevel(g: Grade): Level {
  if (g === 'NR') return 'nr'
  if (g === 'AAA' || g === 'AA' || g === 'A') return 'good'
  if (g === 'BBB' || g === 'BB') return 'watch'
  return 'bad'
}
