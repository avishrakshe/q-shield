import { ScrollView, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'

import {
  GRADE_COLOR,
  gradeLevel,
  usd,
  type IndexAsset,
  type IndexSummary,
} from '@/features/qgrade/data-access/qgrade-api'
import { QgradeUiGradeBadge } from '@/features/qgrade/ui/qgrade-ui-report-card'
import { Eyebrow, Panel, Skeleton, TokenLogo, useCountUp } from '@/features/ui/ui-kit'
import { rise } from '@/features/ui/ui-motion'
import { UiPressable } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'

const POWER: Record<string, string> = {
  mint: 'mint',
  freeze: 'freeze',
  upgrade: 'upgrade',
  permanent_delegate: 'move funds',
}

export function daysUntil(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000))
}

/** One-line risk caption for a token, e.g. "1 key can mint". */
export function riskCaption(a: Pick<IndexAsset, 'grade' | 'keysToCompromise' | 'worstPower'>): string {
  if (a.grade === 'AAA') return 'No key left to steal'
  if (a.grade === 'NR') return 'Not rated yet'
  const k = a.keysToCompromise
  const p = POWER[a.worstPower ?? ''] ?? 'control it'
  if (k === null) return `Can ${p}`
  return `${k} ${k === 1 ? 'key' : 'keys'} can ${p}`
}

/** Hero card: the whole Solana index in one glance (counts up, stacked grade bar, Q-Day countdown). */
export function QgradeUiIndexHero({ data }: { data: IndexSummary }) {
  const t = data.totals
  const rated = useCountUp(t.rated)
  const risk = useCountUp(t.valueAtRiskUsd, 1100)
  const g = t.byGrade
  const good = g.AAA + g.AA + g.A
  const watch = g.BBB + g.BB
  const bad = g.B + g.C + g.D
  const all = Math.max(1, good + watch + bad + g.NR)
  const segs: [number, string, string][] = [
    [good, C.good, 'Safe'],
    [watch, C.watch, 'Shared'],
    [bad, C.bad, 'One key'],
    [g.NR, C.nr, 'NR'],
  ]
  return (
    <Panel delay={120} glow style={{ gap: 14 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Eyebrow>Solana PQ index</Eyebrow>
        <View
          style={{
            backgroundColor: '#ff7a2f1f',
            borderColor: '#ff7a2f55',
            borderRadius: 999,
            borderWidth: 1,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: C.accentSoft, fontFamily: F.displaySemi, fontSize: 11.5 }}>
            PQ registry in {daysUntil(data.registryDeadline)} days
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 18 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.fg, fontFamily: F.display, fontSize: 40, letterSpacing: -1.5 }}>
            {Math.round(rated)}
          </Text>
          <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 12.5 }}>tokens and programs rated</Text>
        </View>
        <View style={{ flex: 1.2 }}>
          <Text style={{ color: C.bad, fontFamily: F.display, fontSize: 40, letterSpacing: -1.5 }}>{usd(risk)}</Text>
          <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 12.5 }}>behind keys with no PQ backup</Text>
        </View>
      </View>
      <View style={{ borderRadius: 6, flexDirection: 'row', gap: 3, height: 10, overflow: 'hidden' }}>
        {segs.map(([n, color], i) =>
          n > 0 ? (
            <Animated.View
              entering={rise(i, 300)}
              key={i}
              style={{ backgroundColor: color, borderRadius: 3, flex: n / all }}
            />
          ) : null,
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {segs.map(([n, color, label]) => (
          <View key={label} style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
            <View style={{ backgroundColor: color, borderRadius: 4, height: 8, width: 8 }} />
            <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 12 }}>
              {label} <Text style={{ color: C.fg }}>{Math.round((n / all) * 100)}%</Text>
            </Text>
          </View>
        ))}
      </View>
    </Panel>
  )
}

export function QgradeUiIndexHeroSkeleton() {
  return (
    <Panel style={{ gap: 14 }}>
      <Skeleton h={12} w="35%" />
      <View style={{ flexDirection: 'row', gap: 18 }}>
        <Skeleton h={40} w="40%" />
        <Skeleton h={40} w="45%" />
      </View>
      <Skeleton h={10} />
    </Panel>
  )
}

/** Horizontal carousel card: a big token, its grade and what one attacker could do. */
function ExposedCard({ a, index, onPress }: { a: IndexAsset; index: number; onPress(): void }) {
  const c = GRADE_COLOR[gradeLevel(a.grade)]
  return (
    <Animated.View entering={rise(index, 200)}>
      <UiPressable
        onPress={onPress}
        scaleTo={0.96}
        style={{
          backgroundColor: C.panel,
          borderColor: C.line,
          borderRadius: 22,
          borderWidth: 1,
          gap: 10,
          padding: 14,
          width: 158,
        }}
      >
        <View style={{ alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' }}>
          <TokenLogo label={a.symbol ?? a.mint} size={38} uri={a.imageUrl} />
          <QgradeUiGradeBadge grade={a.grade} size="sm" />
        </View>
        <View>
          <Text numberOfLines={1} style={{ color: C.fg, fontFamily: F.display, fontSize: 17, letterSpacing: -0.3 }}>
            {a.symbol}
          </Text>
          <Text numberOfLines={1} style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>
            {a.name}
          </Text>
        </View>
        <View style={{ backgroundColor: `${c}1a`, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 }}>
          <Text numberOfLines={1} style={{ color: c, fontFamily: F.medium, fontSize: 11.5 }}>
            {riskCaption(a)}
          </Text>
        </View>
        <Text style={{ color: C.muted, fontFamily: 'monospace', fontSize: 12 }}>{usd(a.marketCapUsd)} cap</Text>
      </UiPressable>
    </Animated.View>
  )
}

export function QgradeUiExposedCarousel({ items, onPick }: { items: IndexAsset[]; onPick(mint: string): void }) {
  return (
    <ScrollView
      contentContainerStyle={{ gap: 10, paddingHorizontal: 18 }}
      decelerationRate="fast"
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={168}
      style={{ marginHorizontal: -18 }}
    >
      {items.map((a, i) => (
        <ExposedCard a={a} index={i} key={a.mint} onPress={() => onPick(a.mint)} />
      ))}
    </ScrollView>
  )
}

/** Compact token row for lists. */
export function QgradeUiTokenRow({
  a,
  index,
  first,
  onPress,
}: {
  a: IndexAsset
  index: number
  first?: boolean
  onPress(): void
}) {
  return (
    <Animated.View entering={rise(index, 250)}>
      <UiPressable
        haptic="select"
        onPress={onPress}
        scaleTo={0.985}
        style={{
          alignItems: 'center',
          borderTopColor: C.lineSoft,
          borderTopWidth: first ? 0 : 1,
          flexDirection: 'row',
          gap: 12,
          paddingVertical: 11,
        }}
      >
        <TokenLogo label={a.symbol ?? a.mint} size={38} uri={a.imageUrl} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 15 }}>
            {a.symbol}
          </Text>
          <Text numberOfLines={1} style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>
            {riskCaption(a)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ color: C.fg, fontFamily: 'monospace', fontSize: 13 }}>{usd(a.marketCapUsd)}</Text>
          <QgradeUiGradeBadge grade={a.grade} size="sm" />
        </View>
      </UiPressable>
    </Animated.View>
  )
}
