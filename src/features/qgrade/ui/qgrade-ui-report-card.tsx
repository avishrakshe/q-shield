import { Card } from 'heroui-native/card'
import { Image, Linking, Pressable, Text, View } from 'react-native'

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

const LEVEL_TEXT: Record<Level, string> = { good: 'Low', watch: 'Watch', bad: 'High', nr: 'Info' }

export function QgradeUiGradeBadge({ grade, size = 'md' }: { grade: Grade; size?: 'sm' | 'md' | 'xl' }) {
  const c = GRADE_COLOR[gradeLevel(grade)]
  const font = size === 'xl' ? 56 : size === 'sm' ? 11 : 14
  return (
    <View
      accessibilityLabel={`grade ${grade}`}
      style={{
        alignSelf: 'flex-start',
        backgroundColor: `${c}22`,
        borderColor: `${c}88`,
        borderRadius: size === 'xl' ? 20 : 999,
        borderWidth: 1,
        paddingHorizontal: size === 'xl' ? 18 : 8,
        paddingVertical: size === 'xl' ? 4 : 2,
      }}
    >
      <Text style={{ color: c, fontSize: font, fontWeight: '800', letterSpacing: 1 }}>{grade}</Text>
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

export function QgradeUiReportCard({ report }: { report: ExposureReport }) {
  const factors = report.factors.filter((f) => f.id !== 'liquidity')
  return (
    <View className="gap-4">
      <Card className="gap-3 p-4">
        <Card.Body className="gap-3">
          <View className="flex-row items-center gap-3">
            {report.imageUrl ? (
              <Image source={{ uri: report.imageUrl }} style={{ borderRadius: 20, height: 40, width: 40 }} />
            ) : null}
            <View className="flex-1">
              <Card.Title className="text-xl font-bold">{report.symbol ?? report.asset.slice(0, 8)}</Card.Title>
              {report.name ? <Card.Description>{report.name}</Card.Description> : null}
            </View>
            <QgradeUiGradeBadge grade={report.grade} size="xl" />
          </View>
          <Text className="text-base leading-relaxed text-foreground">{headline(report)}</Text>
          <Text className="text-sm leading-relaxed text-muted">{report.summary}</Text>
        </Card.Body>
      </Card>

      {factors.map((f) => (
        <Card key={f.id} className="p-4" style={{ borderLeftColor: GRADE_COLOR[f.level], borderLeftWidth: 3 }}>
          <Card.Body className="gap-1">
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 text-sm text-muted">{f.label}</Text>
              <Text style={{ color: GRADE_COLOR[f.level], fontSize: 11, fontWeight: '700' }}>
                {LEVEL_TEXT[f.level]}
              </Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">{factorValue(f)}</Text>
            <Text className="text-xs leading-relaxed text-muted">{f.explanation}</Text>
          </Card.Body>
        </Card>
      ))}

      {report.security.crossCheck.map((c) => (
        <Text key={c} className="rounded-xl bg-yellow-500/10 p-3 text-xs text-foreground">
          {c}
        </Text>
      ))}

      <Card className="p-4">
        <Card.Body className="gap-2">
          <Text className="text-sm font-semibold text-foreground">Token security (CoinGecko)</Text>
          <Row k="Mint authority flag" v={report.security.cgMintAuthority ?? 'NR'} />
          <Row k="Freeze authority flag" v={report.security.cgFreezeAuthority ?? 'NR'} />
          <Row
            k="GeckoTerminal score"
            v={report.security.gtScore === null ? 'NR' : report.security.gtScore.toFixed(0)}
          />
          <Row k="Holders" v={report.security.holderCount?.toLocaleString('en-US') ?? 'NR'} />
          <Row
            k="Top 10 own"
            v={report.security.top10Percent === null ? 'NR' : `${report.security.top10Percent.toFixed(1)}%`}
          />
          <Row k="Liquidity" v={usd(report.market.liquidityUsd)} />
        </Card.Body>
      </Card>

      <Pressable onPress={() => Linking.openURL(`${QGRADE_API}/asset/${report.asset}`)}>
        <Text className="text-center text-sm text-blue-500">Full report and sources on q-grade ↗</Text>
      </Pressable>
      <Text className="text-center text-xs text-muted">{report.attribution}</Text>
      <Text className="text-center text-[11px] leading-relaxed text-muted">{report.disclaimer}</Text>
    </View>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-sm text-muted">{k}</Text>
      <Text className="font-mono text-sm text-foreground">{v}</Text>
    </View>
  )
}
