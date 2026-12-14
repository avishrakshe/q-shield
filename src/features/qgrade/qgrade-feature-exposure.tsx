import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Clipboard from 'expo-clipboard'
import { useEffect, useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { createMMKV } from 'react-native-mmkv'
import Svg, { Circle, Path } from 'react-native-svg'

import { useBackupRecord } from '@/features/qgrade/data-access/pq-backup'
import {
  GRADE_COLOR,
  extractAddress,
  fetchWallet,
  gradeLevel,
  usd,
  type WalletReport,
} from '@/features/qgrade/data-access/qgrade-api'
import { $pro } from '@/features/qgrade/data-access/watchlist'
import { QgradeUiGradeBadge } from '@/features/qgrade/ui/qgrade-ui-report-card'
import {
  Body,
  Callout,
  Chip,
  Eyebrow,
  H2,
  type IconName,
  Panel,
  SectionHeader,
  Skeleton,
  TokenLogo,
  UiButton,
  UiScreen,
} from '@/features/ui/ui-kit'
import { tap } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

const storage = createMMKV({ id: 'q-shield-profile' })
type SeedAnswer = 'yes' | 'no' | 'unsure'

/** Shield mark used on the connect screen: an ember shield with a broken key ring inside. */
function ShieldMark() {
  return (
    <Svg height={92} viewBox="0 0 96 96" width={92}>
      <Path
        d="M48 6 82 18v26c0 22-14.6 38.4-34 46C28.6 82.4 14 66 14 44V18L48 6Z"
        fill="#ff7a2f14"
        stroke={C.accent}
        strokeWidth={2.5}
      />
      <Circle cx={48} cy={44} fill="none" r={14} stroke={C.accentSoft} strokeDasharray="60 28" strokeWidth={3} />
      <Path d="M48 58v14M42 66h12" stroke={C.accentSoft} strokeLinecap="round" strokeWidth={3} />
    </Svg>
  )
}

const WHAT_YOU_GET: [IconName, string, string][] = [
  ['pie-chart-outline', 'Value at risk', 'How much of your portfolio sits behind keys with no post-quantum backup.'],
  ['key-outline', 'Single-key tokens', 'Which of your tokens one stolen key could mint, freeze or upgrade.'],
  ['checkbox-outline', 'Readiness checklist', 'Four steps to be ready before Solana’s PQ registry goes live.'],
]

export function QgradeFeatureExposure() {
  const { account, connect } = useMobileWallet()
  const [lookup, setLookup] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  if (account) return <Connected address={account.address} />
  if (lookup) return <Connected address={lookup} onClose={() => setLookup(null)} readOnly />
  const draftAddr = extractAddress(draft)
  return (
    <UiScreen eyebrow="Your wallet" title="My exposure">
      <Panel glow style={{ alignItems: 'center', gap: 14, paddingVertical: 26 }}>
        <ShieldMark />
        <H2 style={{ textAlign: 'center' }}>How exposed is your wallet?</H2>
        <Body style={{ textAlign: 'center' }}>
          Connect once and Q-Shield grades every token you hold. Read-only: it only sees your public address.
        </Body>
        <View style={{ alignSelf: 'stretch', marginTop: 2 }}>
          <WalletUiConnectButton connect={connect} size="lg">
            Connect wallet
          </WalletUiConnectButton>
        </View>
      </Panel>

      <SectionHeader title="Or check any address" />
      <Panel delay={80} style={{ gap: 10 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: C.bg,
            borderColor: C.line,
            borderRadius: 16,
            borderWidth: 1,
            flexDirection: 'row',
            gap: 8,
            paddingHorizontal: 12,
          }}
        >
          <Ionicons color={C.faint} name="wallet-outline" size={17} />
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setDraft}
            onSubmitEditing={() => draftAddr && setLookup(draftAddr)}
            placeholder="Any Solana wallet address"
            placeholderTextColor={C.faint}
            returnKeyType="go"
            selectionColor={C.accent}
            style={{ color: C.fg, flex: 1, fontFamily: F.medium, fontSize: 14.5, height: 46 }}
            value={draft}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <UiButton
            icon="clipboard-outline"
            onPress={async () => {
              const s = await Clipboard.getStringAsync()
              const a = s ? extractAddress(s) : null
              if (a) setLookup(a)
              else setDraft(s ?? '')
            }}
            size="sm"
            style={{ flex: 1 }}
            variant="secondary"
          >
            Paste
          </UiButton>
          <UiButton
            disabled={!draftAddr}
            icon="arrow-forward"
            onPress={() => draftAddr && setLookup(draftAddr)}
            size="sm"
            style={{ flex: 1 }}
          >
            Check
          </UiButton>
        </View>
      </Panel>

      <SectionHeader title="What you'll see" />
      {WHAT_YOU_GET.map(([icon, title, body], i) => (
        <Panel delay={120 + i * 60} key={title} style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
          <View
            style={{
              alignItems: 'center',
              backgroundColor: '#ff7a2f1f',
              borderRadius: 14,
              height: 44,
              justifyContent: 'center',
              width: 44,
            }}
          >
            <Ionicons color={C.accent} name={icon} size={21} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 15.5 }}>{title}</Text>
            <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 13, lineHeight: 18 }}>{body}</Text>
          </View>
        </Panel>
      ))}
    </UiScreen>
  )
}

function Connected({ address, readOnly, onClose }: { address: string; readOnly?: boolean; onClose?: () => void }) {
  const wallet = useQuery({
    queryFn: () => fetchWallet(address),
    queryKey: ['qgrade-wallet', address],
    staleTime: 5 * 60_000,
  })
  const sgt = useHasSeekerGenesisToken(address as never)
  const backup = useBackupRecord(address)
  const [seed, setSeedState] = useState<SeedAnswer | null>(
    () => (storage.getString(`seed:${address}`) as SeedAnswer) ?? null,
  )
  const setSeed = (v: SeedAnswer) => {
    tap('select')
    storage.set(`seed:${address}`, v)
    setSeedState(v)
  }
  useEffect(() => {
    // Pro comes only from the wallet you connected, never from an address you looked up
    if (!readOnly) $pro.set(sgt.data === true)
  }, [readOnly, sgt.data])

  return (
    <UiScreen
      eyebrow={`${readOnly ? 'Read-only · ' : ''}${address.slice(0, 4)}…${address.slice(-4)}`}
      right={
        onClose ? (
          <Chip icon="close" onPress={onClose}>
            Close
          </Chip>
        ) : sgt.data ? (
          <View
            style={{
              backgroundColor: '#ff7a2f1f',
              borderColor: '#ff7a2f55',
              borderRadius: 999,
              borderWidth: 1,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <Text style={{ color: C.accentSoft, fontFamily: F.displaySemi, fontSize: 11 }}>SEEKER PRO</Text>
          </View>
        ) : null
      }
      title={readOnly ? 'Wallet exposure' : 'My exposure'}
    >
      {wallet.isPending ? (
        <Panel>
          <Skeleton h={12} w="40%" />
          <Skeleton h={40} w="60%" />
          <Skeleton h={10} />
          <Skeleton h={14} w="90%" />
        </Panel>
      ) : wallet.error ? (
        <Panel>
          <Callout icon="cloud-offline-outline" tone="bad">
            {wallet.error.message}
          </Callout>
          <UiButton icon="refresh" onPress={() => wallet.refetch()} variant="secondary">
            Try again
          </UiButton>
        </Panel>
      ) : (
        <Summary w={wallet.data} />
      )}

      {readOnly ? null : (
        <Checklist
          hasBackup={backup.data ? true : backup.data === null ? false : undefined}
          pro={sgt.data}
          report={wallet.data}
          seed={seed}
          setSeed={setSeed}
        />
      )}

      {wallet.data ? <Holdings w={wallet.data} /> : null}
    </UiScreen>
  )
}

function Summary({ w }: { w: WalletReport }) {
  const total = w.totalValueUsd || 0
  const risk = total > 0 ? w.valueAtRiskUsd / total : 0
  const unrated = total > 0 ? w.unratedValueUsd / total : 0
  const pct = Math.round(risk * 100)
  return (
    <Panel glow>
      <Eyebrow color={C.muted}>Priced holdings · mainnet</Eyebrow>
      <Text style={{ color: C.fg, fontFamily: F.display, fontSize: 44, letterSpacing: -1.6 }}>{usd(total)}</Text>
      <View
        style={{ backgroundColor: C.panel3, borderRadius: 6, flexDirection: 'row', height: 12, overflow: 'hidden' }}
      >
        <Animated.View entering={FadeIn.duration(600)} style={{ backgroundColor: C.bad, width: `${risk * 100}%` }} />
        <Animated.View
          entering={FadeIn.delay(150).duration(600)}
          style={{ backgroundColor: C.nr, width: `${unrated * 100}%` }}
        />
        <Animated.View entering={FadeIn.delay(300).duration(600)} style={{ backgroundColor: C.good, flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Legend color={C.bad} label={`At risk ${usd(w.valueAtRiskUsd)}`} />
        {w.unratedValueUsd > 0 ? <Legend color={C.nr} label={`NR ${usd(w.unratedValueUsd)}`} /> : null}
        <Legend color={C.good} label="Covered" />
      </View>
      <Body muted={false}>
        {total > 0
          ? `${pct}% of your value sits in tokens whose mint, freeze or upgrade keys have no post-quantum backup yet.`
          : 'No priced tokens found in this wallet yet.'}
      </Body>
      <Text style={{ color: C.faint, fontFamily: F.medium, fontSize: 11 }}>{w.attribution}</Text>
    </Panel>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
      <View style={{ backgroundColor: color, borderRadius: 4, height: 8, width: 8 }} />
      <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 12 }}>{label}</Text>
    </View>
  )
}

function Holdings({ w }: { w: WalletReport }) {
  if (!w.holdings.length) return null
  return (
    <Panel delay={160} style={{ gap: 4 }}>
      <H2 style={{ marginBottom: 6 }}>Per token</H2>
      {w.holdings.map((h, i) => (
        <View
          key={h.mint}
          style={{
            alignItems: 'center',
            borderTopColor: C.lineSoft,
            borderTopWidth: i ? 1 : 0,
            flexDirection: 'row',
            gap: 12,
            paddingVertical: 10,
          }}
        >
          <TokenLogo label={h.symbol ?? h.mint} size={34} uri={h.imageUrl} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 15 }}>
              {h.symbol ?? `${h.mint.slice(0, 4)}…${h.mint.slice(-4)}`}
            </Text>
            <Text
              numberOfLines={1}
              style={{ color: GRADE_COLOR[gradeLevel(h.grade)], fontFamily: F.body, fontSize: 12 }}
            >
              {gradeHint(h.grade)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text style={{ color: C.fg, fontFamily: 'monospace', fontSize: 13 }}>{usd(h.valueUsd)}</Text>
            <QgradeUiGradeBadge grade={h.grade} size="sm" />
          </View>
        </View>
      ))}
      {w.droppedDust > 0 ? (
        <Body size={12}>{w.droppedDust} tokens under $1 or without a price are not shown.</Body>
      ) : null}
    </Panel>
  )
}

function gradeHint(g: WalletReport['holdings'][number]['grade']): string {
  const l = gradeLevel(g)
  if (g === 'AAA') return 'No authority key left to steal'
  if (l === 'good') return 'Controlled by a multisig of 3+ keys'
  if (l === 'watch') return 'Two keys, or a key that can only freeze'
  if (l === 'bad') return 'One key can mint, upgrade or move it'
  return 'Not rated yet'
}

function Checklist({
  seed,
  setSeed,
  report,
  hasBackup,
  pro,
}: {
  seed: SeedAnswer | null
  setSeed(v: SeedAnswer): void
  report?: WalletReport
  hasBackup?: boolean
  pro?: boolean
}) {
  const singleKey = report?.holdings.filter((h) => gradeLevel(h.grade) === 'bad') ?? []
  const steps = [seed === 'yes', report ? singleKey.length === 0 : false, hasBackup === true, pro === true]
  const done = steps.filter(Boolean).length
  return (
    <Panel delay={80} style={{ gap: 16 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <H2>Readiness checklist</H2>
        <Text style={{ color: C.accentSoft, fontFamily: F.displaySemi, fontSize: 13 }}>
          {done}/{steps.length}
        </Text>
      </View>
      <View style={{ backgroundColor: C.panel3, borderRadius: 3, height: 5, marginTop: -6, overflow: 'hidden' }}>
        <View style={{ backgroundColor: C.accent, height: '100%', width: `${(done / steps.length) * 100}%` }} />
      </View>

      <Item done={seed === 'yes'} title="Was this wallet created from a seed phrase (12 or 24 words)?">
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {(['yes', 'no', 'unsure'] as const).map((v) => (
            <UiButton key={v} onPress={() => setSeed(v)} size="sm" variant={seed === v ? 'primary' : 'secondary'}>
              {v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'Not sure'}
            </UiButton>
          ))}
        </View>
        {seed === 'yes' ? (
          <Note>
            Good. Solana&apos;s plan (Ed25519-PoKoS) lets seed-derived wallets prove ownership even after the curve is
            broken. Keep the seed phrase offline; it is what you will need.
          </Note>
        ) : seed === 'no' ? (
          <Note>
            That recovery path covers seed-derived keys only. Wallets created without a seed (some exchanges, MPC or raw
            key files) will need another route, such as a registered backup key, once the registry is live.
          </Note>
        ) : seed === 'unsure' ? (
          <Note>If your wallet app ever showed you 12 or 24 words to write down, the answer is yes.</Note>
        ) : null}
      </Item>

      <Item
        done={report ? singleKey.length === 0 : undefined}
        title={
          report
            ? singleKey.length
              ? `${singleKey.length} of your tokens can be minted, upgraded or moved by a single key`
              : 'None of your tokens depends on a single issuer key'
            : 'Your tokens and their issuer keys'
        }
      >
        {singleKey.length ? (
          <Note>
            {singleKey.map((h) => h.symbol ?? h.mint.slice(0, 4)).join(', ')}: their issuers have not moved control to a
            multisig. You can&apos;t fix this yourself; it&apos;s worth knowing who you depend on.
          </Note>
        ) : null}
      </Item>

      <Item done={hasBackup} title="Post-quantum backup key committed (devnet demo)">
        <Note>
          {hasBackup
            ? 'A commitment to your backup key is recorded on the Q-Grade devnet registry.'
            : 'Generate one in the Backup tab. The official Solana PQ Key Registry targets mainnet on 31 March 2027; this demo uses devnet.'}
        </Note>
      </Item>

      <Item done={pro === true} title="Seeker Genesis Token">
        <Note>
          {pro
            ? 'Verified onchain: Pro watchlist unlocked (unlimited tokens).'
            : 'Not found on this wallet. Seeker owners get an unlimited watchlist; everyone else can watch 3 tokens.'}
        </Note>
      </Item>
    </Panel>
  )
}

function Item({ done, title, children }: { done?: boolean; title: string; children?: React.ReactNode }) {
  const color = done === undefined ? C.nr : done ? C.good : C.watch
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: done ? `${C.good}22` : 'transparent',
          borderColor: color,
          borderRadius: 12,
          borderWidth: 1.5,
          height: 24,
          justifyContent: 'center',
          marginTop: 1,
          width: 24,
        }}
      >
        {done ? <Ionicons color={C.good} name="checkmark" size={15} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 14.5, lineHeight: 20 }}>{title}</Text>
        {children}
      </View>
    </View>
  )
}

const Note = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 6 }}>{children}</Text>
)
