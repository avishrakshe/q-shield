import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'

import {
  GRADE_COLOR,
  QGRADE_API,
  gradeLevel,
  usd,
  type ExposureReport,
  type Grade,
  type Level,
  type ReportFactor,
} from '@/features/qgrade/data-access/qgrade-api'
import {
  Body,
  Callout,
  Eyebrow,
  H2,
  KV,
  Panel,
  Skeleton,
  TokenLogo,
  UiButton,
  type IconName,
} from '@/features/ui/ui-kit'
import { UiPressable } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'

const LEVEL_TEXT: Record<Level, string> = { good: 'Low risk', watch: 'Watch', bad: 'High risk', nr: 'Info' }

/** how far round the dial each grade fills: AAA closes the ring, D barely starts it */
const GRADE_FILL: Record<Grade, number> = {
  AAA: 1,
  AA: 0.88,
  A: 0.76,
  BBB: 0.62,
  BB: 0.5,
  B: 0.36,
  C: 0.24,
  D: 0.12,
  NR: 0,
}

export function QgradeUiGradeBadge({ grade, size = 'md' }: { grade: Grade; size?: 'sm' | 'md' | 'xl' }) {
  const c = GRADE_COLOR[gradeLevel(grade)]
  const font = size === 'xl' ? 56 : size === 'sm' ? 11 : 14
  return (
    <View
      accessibilityLabel={`grade ${grade}`}
      style={{
        alignItems: 'center',
        backgroundColor: `${c}1f`,
        borderColor: `${c}66`,
        borderRadius: 999,
        borderWidth: 1,
        minWidth: size === 'sm' ? 40 : 48,
        paddingHorizontal: size === 'xl' ? 18 : 8,
        paddingVertical: size === 'xl' ? 4 : 3,
      }}
    >
      <Text style={{ color: c, fontFamily: F.display, fontSize: font, letterSpacing: 0.6 }}>{grade}</Text>
    </View>
  )
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

/** The Q-Grade dial: a 270° gauge that sweeps to the grade, like an instrument needle settling. */
export function QgradeUiGradeDial({ grade, size = 136 }: { grade: Grade; size?: number }) {
  const color = GRADE_COLOR[gradeLevel(grade)]
  const stroke = 11
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const arc = circ * 0.75
  const p = useSharedValue(0)
  useEffect(() => {
    p.set(0)
    p.set(withDelay(150, withTiming(GRADE_FILL[grade], { duration: 1100, easing: Easing.out(Easing.cubic) })))
  }, [grade, p])
  const props = useAnimatedProps(() => ({ strokeDashoffset: arc * (1 - p.value) }))
  return (
    <View accessibilityLabel={`Q-Grade ${grade}`} style={{ height: size, width: size }}>
      <Svg height={size} style={{ transform: [{ rotate: '135deg' }] }} width={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={r}
          stroke={C.panel3}
          strokeDasharray={`${arc} ${circ}`}
          strokeLinecap="round"
          strokeWidth={stroke}
        />
        <AnimatedCircle
          animatedProps={props}
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={r}
          stroke={color}
          strokeDasharray={`${arc} ${circ}`}
          strokeLinecap="round"
          strokeWidth={stroke}
        />
      </Svg>
      <View
        style={{
          alignItems: 'center',
          bottom: 0,
          justifyContent: 'center',
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        }}
      >
        <Text style={{ color, fontFamily: F.display, fontSize: grade.length > 2 ? 34 : 40, letterSpacing: -1 }}>
          {grade}
        </Text>
        <Text style={{ color: C.faint, fontFamily: F.medium, fontSize: 10, letterSpacing: 1.4, marginTop: -2 }}>
          Q-GRADE
        </Text>
      </View>
    </View>
  )
}

function factorValue(f: ReportFactor): string {
  if (f.value === null) return 'NR'
  if (f.unit === 'usd' && typeof f.value === 'number') return usd(f.value)
  if (f.unit === 'percent' && typeof f.value === 'number') return `${f.value.toFixed(1)}%`
  if (f.unit === 'keys') return `${f.value} ${f.value === 1 ? 'key' : 'keys'}`
  return String(f.value)
}

/** Plain-language headline: who could take over this token today. */
export function headline(r: ExposureReport): string {
  const live = r.authorities.filter((a) => a.rotation !== 'nothing_to_steal')
  if (r.grade === 'NR') return 'We could not resolve who controls this token yet, so it is not rated.'
  if (!live.length)
    return 'Nobody can mint, freeze or change this token any more. There is no authority key left to steal.'
  const single = live.filter((a) => a.rotation === 'bare_key')
  if (single.length)
    return `One single key can ${single.map((a) => POWER_VERB[a.power]).join(' and ')}. If that key were ever broken, the token would be in someone else's hands.`
  const worst = Math.min(...live.map((a) => a.keysToCompromise ?? Infinity))
  return `Control is shared: an attacker would need ${Number.isFinite(worst) ? worst : 'several'} keys to ${POWER_VERB[live[0]!.power]}.`
}

const POWER_VERB: Record<string, string> = {
  mint: 'mint new supply',
  freeze: "freeze holders' balances",
  upgrade: 'rewrite its program',
  permanent_delegate: "move anyone's balance",
}
const POWER_LABEL: Record<string, string> = {
  mint: 'Mint new supply',
  freeze: 'Freeze balances',
  upgrade: 'Rewrite the program',
  permanent_delegate: "Move anyone's tokens",
}
const POWER_ICON: Record<string, IconName> = {
  mint: 'add-circle-outline',
  freeze: 'snow-outline',
  upgrade: 'code-slash-outline',
  permanent_delegate: 'swap-horizontal-outline',
}

type Authority = ExposureReport['authorities'][number]

function holderText(a: Authority): string {
  switch (a.rotation) {
    case 'nothing_to_steal':
      return 'Revoked: no key left'
    case 'bare_key':
      return 'One ordinary wallet key'
    case 'multisig':
      return a.threshold && a.members ? `Multisig, ${a.threshold} of ${a.members} keys` : 'Multisig'
    case 'smart_account':
      return a.threshold && a.members ? `Smart account, ${a.threshold} of ${a.members}` : 'Smart account'
    case 'program':
      return 'Held by a program'
    default:
      return 'Holder not resolved'
  }
}

/** One dot per key an attacker must break; hollow dots are the other signers they could skip. */
function KeyDots({ a }: { a: Authority }) {
  if (a.rotation === 'nothing_to_steal') return <Ionicons color={C.good} name="checkmark-circle" size={20} />
  const need = a.keysToCompromise
  if (need === null) return <Text style={{ color: C.nr, fontFamily: F.medium, fontSize: 12 }}>NR</Text>
  const color = need <= 1 ? C.bad : need === 2 ? C.watch : C.good
  const shown = Math.min(need, 5)
  const spare = Math.max(0, Math.min((a.members ?? need) - need, 5 - shown))
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: shown }, (_, i) => (
        <View key={`n${i}`} style={{ backgroundColor: color, borderRadius: 5, height: 10, width: 10 }} />
      ))}
      {Array.from({ length: spare }, (_, i) => (
        <View
          key={`s${i}`}
          style={{ borderColor: `${color}88`, borderRadius: 5, borderWidth: 1.5, height: 10, width: 10 }}
        />
      ))}
      {need > 5 ? <Text style={{ color, fontFamily: F.medium, fontSize: 11 }}>+{need - 5}</Text> : null}
    </View>
  )
}

/** "Key map": every power over the token, who holds it, and how many keys a quantum attacker would need. */
function KeyMap({ authorities }: { authorities: Authority[] }) {
  if (!authorities.length) return null
  return (
    <Panel delay={120}>
      <View style={{ gap: 2 }}>
        <Eyebrow>Key map</Eyebrow>
        <H2>Keys an attacker must break</H2>
      </View>
      {authorities.map((a, i) => (
        <View
          key={`${a.power}-${i}`}
          style={{
            alignItems: 'center',
            borderTopColor: C.lineSoft,
            borderTopWidth: i ? 1 : 0,
            flexDirection: 'row',
            gap: 12,
            paddingTop: i ? 12 : 4,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              backgroundColor: C.panel2,
              borderColor: C.line,
              borderRadius: 12,
              borderWidth: 1,
              height: 38,
              justifyContent: 'center',
              width: 38,
            }}
          >
            <Ionicons color={C.accentSoft} name={POWER_ICON[a.power] ?? 'key-outline'} size={18} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 14.5 }}>
              {POWER_LABEL[a.power] ?? a.power}
            </Text>
            <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 12.5 }}>
              {holderText(a)}
              {a.pqBackup ? ' · PQ backup ✓' : ''}
            </Text>
          </View>
          <KeyDots a={a} />
        </View>
      ))}
    </Panel>
  )
}

function FactorTile({ f, delay }: { f: ReportFactor; delay: number }) {
  const [open, setOpen] = useState(false)
  const c = GRADE_COLOR[f.level]
  return (
    <Animated.View entering={FadeIn.delay(delay).duration(380)} style={{ width: '48.5%' }}>
      <UiPressable
        haptic="select"
        onPress={() => setOpen((o) => !o)}
        scaleTo={0.98}
        style={{
          backgroundColor: C.panel,
          borderColor: C.line,
          borderRadius: 20,
          borderWidth: 1,
          gap: 6,
          minHeight: 118,
          padding: 14,
        }}
      >
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
          <View style={{ backgroundColor: c, borderRadius: 4, height: 8, width: 8 }} />
          <Text style={{ color: c, fontFamily: F.medium, fontSize: 11 }}>{LEVEL_TEXT[f.level]}</Text>
        </View>
        <Text numberOfLines={1} style={{ color: C.fg, fontFamily: F.display, fontSize: 22, letterSpacing: -0.6 }}>
          {factorValue(f)}
        </Text>
        <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 12.5, lineHeight: 17 }}>{f.label}</Text>
        {open ? (
          <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12, lineHeight: 17 }}>{f.explanation}</Text>
        ) : null}
      </UiPressable>
    </Animated.View>
  )
}

export function QgradeUiReportCard({ report }: { report: ExposureReport }) {
  const factors = report.factors.filter((f) => f.id !== 'liquidity')
  const label = report.symbol ?? report.asset.slice(0, 4)
  return (
    <View style={{ gap: 14 }}>
      <Panel glow>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
              <TokenLogo label={label} size={42} uri={report.imageUrl} />
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={{ color: C.fg, fontFamily: F.display, fontSize: 22, letterSpacing: -0.5 }}
                >
                  {label}
                </Text>
                {report.name ? (
                  <Text numberOfLines={1} style={{ color: C.muted, fontFamily: F.body, fontSize: 13 }}>
                    {report.name}
                  </Text>
                ) : null}
              </View>
            </View>
            <Text style={{ color: C.faint, fontFamily: 'monospace', fontSize: 11 }}>
              {report.asset.slice(0, 6)}…{report.asset.slice(-6)}
            </Text>
          </View>
          <QgradeUiGradeDial grade={report.grade} size={124} />
        </View>
        <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 17, letterSpacing: -0.3, lineHeight: 24 }}>
          {headline(report)}
        </Text>
        <Body>{report.summary}</Body>
      </Panel>

      <KeyMap authorities={report.authorities} />

      {factors.length ? (
        <View style={{ gap: 10 }}>
          <View
            style={{
              alignItems: 'baseline',
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingHorizontal: 4,
            }}
          >
            <Eyebrow>Risk factors</Eyebrow>
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5 }}>Tap a tile for why</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
            {factors.map((f, i) => (
              <FactorTile delay={180 + i * 60} f={f} key={f.id} />
            ))}
          </View>
        </View>
      ) : null}

      {report.security.crossCheck.map((c) => (
        <Callout icon="git-compare-outline" key={c} tone="watch">
          {c}
        </Callout>
      ))}

      <Panel delay={240} style={{ gap: 0 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
          <H2 style={{ fontSize: 17 }}>Token security</H2>
          <Text style={{ color: C.faint, fontFamily: F.medium, fontSize: 11 }}>via CoinGecko</Text>
        </View>
        <KV k="Mint authority flag" v={report.security.cgMintAuthority ?? 'NR'} />
        <KV k="Freeze authority flag" v={report.security.cgFreezeAuthority ?? 'NR'} />
        <KV k="GeckoTerminal score" v={report.security.gtScore === null ? 'NR' : report.security.gtScore.toFixed(0)} />
        <KV k="Holders" v={report.security.holderCount?.toLocaleString('en-US') ?? 'NR'} />
        <KV
          k="Top 10 own"
          v={report.security.top10Percent === null ? 'NR' : `${report.security.top10Percent.toFixed(1)}%`}
        />
        <KV k="Liquidity" v={usd(report.market.liquidityUsd)} />
      </Panel>

      <UiButton
        icon="open-outline"
        onPress={() => Linking.openURL(`${QGRADE_API}/asset/${report.asset}`)}
        variant="secondary"
      >
        Full report and sources
      </UiButton>
      <View style={{ gap: 6, paddingHorizontal: 8 }}>
        <Text style={{ color: C.faint, fontFamily: F.medium, fontSize: 11.5, textAlign: 'center' }}>
          {report.attribution}
        </Text>
        <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11, lineHeight: 16, textAlign: 'center' }}>
          {report.disclaimer}
        </Text>
      </View>
    </View>
  )
}

/** Same silhouette as the report card, so the layout doesn't jump when data lands. */
export function QgradeUiReportSkeleton() {
  return (
    <View style={{ gap: 14 }}>
      <Panel>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
              <Skeleton h={42} r={21} w={42} />
              <View style={{ flex: 1, gap: 6 }}>
                <Skeleton h={18} w="60%" />
                <Skeleton h={12} w="40%" />
              </View>
            </View>
            <Skeleton h={10} w="50%" />
          </View>
          <Skeleton h={124} r={62} w={124} />
        </View>
        <Skeleton h={16} />
        <Skeleton h={16} w="80%" />
      </Panel>
      <Panel>
        <Skeleton h={14} w="30%" />
        <Skeleton h={38} />
        <Skeleton h={38} />
      </Panel>
    </View>
  )
}
