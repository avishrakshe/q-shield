// Q-Shield "ember" tokens: the same palette as q-grade.vercel.app, so the app and the site read as one product.
export const C = {
  bg: '#0b0907',
  panel: '#15110e',
  panel2: '#1e1915',
  panel3: '#262019',
  line: '#2b241e',
  lineSoft: '#211b16',
  fg: '#f6f0e8',
  muted: '#a69c8f',
  faint: '#6e655a',
  accent: '#ff7a2f',
  accentSoft: '#ffb27a',
  amber: '#ffb547',
  onAccent: '#140d08',
  good: '#3cae9a',
  watch: '#c4962f',
  bad: '#e85a71',
  nr: '#8c8475',
} as const

export const F = {
  display: 'InterTight_700Bold',
  displaySemi: 'InterTight_600SemiBold',
  medium: 'InterTight_500Medium',
  body: 'InterTight_400Regular',
} as const

/** Clearance for the floating tab bar so the last card is never hidden under it. */
export const TAB_BAR_CLEARANCE = 112
