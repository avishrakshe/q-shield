import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, Text, View } from 'react-native'
import { createMMKV } from 'react-native-mmkv'

import { useBackupRecord } from '@/features/qgrade/data-access/pq-backup'
import { fetchWallet, gradeLevel, usd, type WalletReport } from '@/features/qgrade/data-access/qgrade-api'
import { $pro } from '@/features/qgrade/data-access/watchlist'
import { QgradeUiGradeBadge } from '@/features/qgrade/ui/qgrade-ui-report-card'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'

const storage = createMMKV({ id: 'q-shield-profile' })
type SeedAnswer = 'yes' | 'no' | 'unsure'

export function QgradeFeatureExposure() {
  const { account, connect } = useMobileWallet()
  if (!account)
    return (
      <ShellUiPage centered>
        <Card className="gap-3 p-4">
          <Card.Body className="gap-3">
            <Card.Title className="text-xl font-bold">My exposure</Card.Title>
            <Card.Description className="leading-relaxed">
              Connect your wallet to see which of your tokens answer to a single key, and what you can do before
              Solana&apos;s post-quantum registry goes live. Connecting only shares your public address.
            </Card.Description>
            <WalletUiConnectButton connect={connect} size="lg">
              Connect wallet
            </WalletUiConnectButton>
          </Card.Body>
        </Card>
      </ShellUiPage>
    )
  return <Connected address={account.address} />
}

function Connected({ address }: { address: string }) {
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
    storage.set(`seed:${address}`, v)
    setSeedState(v)
  }
  useEffect(() => {
    $pro.set(sgt.data === true)
  }, [sgt.data])

  return (
    <ShellUiPage>
      {wallet.isPending ? (
        <View className="items-center gap-2 py-10">
          <ActivityIndicator />
          <Text className="text-sm text-muted">Reading your token accounts and grading each token…</Text>
        </View>
      ) : wallet.error ? (
        <Card className="p-4">
          <Card.Body className="gap-2">
            <Text className="text-sm text-red-500">{wallet.error.message}</Text>
            <Button variant="outline" onPress={() => wallet.refetch()}>
              Try again
            </Button>
          </Card.Body>
        </Card>
      ) : (
        <Summary w={wallet.data} />
      )}

      <Checklist
        seed={seed}
        setSeed={setSeed}
        report={wallet.data}
        hasBackup={backup.data ? true : backup.data === null ? false : undefined}
        pro={sgt.data}
      />

      {wallet.data ? <Holdings w={wallet.data} /> : null}
    </ShellUiPage>
  )
}

function Summary({ w }: { w: WalletReport }) {
  const pct = w.totalValueUsd > 0 ? Math.round((w.valueAtRiskUsd / w.totalValueUsd) * 100) : 0
  return (
    <Card className="p-4">
      <Card.Body className="gap-3">
        <Text className="text-sm text-muted">Your priced holdings (mainnet)</Text>
        <Text className="text-4xl font-bold text-foreground">{usd(w.totalValueUsd)}</Text>
        <View className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
          <View style={{ backgroundColor: '#e85a71', height: '100%', width: `${pct}%` }} />
        </View>
        <Text className="text-sm leading-relaxed text-foreground">
          {usd(w.valueAtRiskUsd)} ({pct}%) sits in tokens whose mint, freeze or upgrade keys have no post-quantum backup
          yet.
          {w.unratedValueUsd > 0 ? ` ${usd(w.unratedValueUsd)} is not rated (NR).` : ''}
        </Text>
        <Text className="text-[11px] text-muted">{w.attribution}</Text>
      </Card.Body>
    </Card>
  )
}

function Holdings({ w }: { w: WalletReport }) {
  return (
    <Card className="p-4">
      <Card.Body className="gap-3">
        <Text className="text-base font-semibold text-foreground">Per token</Text>
        {w.holdings.map((h) => (
          <View key={h.mint} className="flex-row items-center gap-3">
            {h.imageUrl ? (
              <Image source={{ uri: h.imageUrl }} style={{ borderRadius: 14, height: 28, width: 28 }} />
            ) : (
              <View style={{ backgroundColor: '#8885', borderRadius: 14, height: 28, width: 28 }} />
            )}
            <View className="flex-1">
              <Text className="font-medium text-foreground">
                {h.symbol ?? `${h.mint.slice(0, 4)}…${h.mint.slice(-4)}`}
              </Text>
              <Text className="text-xs text-muted">{gradeHint(h.grade)}</Text>
            </View>
            <QgradeUiGradeBadge grade={h.grade} size="sm" />
            <Text className="w-20 text-right font-mono text-sm text-foreground">{usd(h.valueUsd)}</Text>
          </View>
        ))}
        {w.droppedDust > 0 ? (
          <Text className="text-xs text-muted">{w.droppedDust} tokens under $1 or without a price are not shown.</Text>
        ) : null}
      </Card.Body>
    </Card>
  )
}

function gradeHint(g: WalletReport['holdings'][number]['grade']): string {
  const l = gradeLevel(g)
  if (g === 'AAA') return 'no authority key left to steal'
  if (l === 'good') return 'controlled by a multisig of 3+ keys'
  if (l === 'watch') return 'two keys, or a single key that can only freeze'
  if (l === 'bad') return 'a single key can mint, upgrade or move it'
  return 'not rated yet'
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
  return (
    <Card className="p-4">
      <Card.Body className="gap-4">
        <Text className="text-base font-semibold text-foreground">Readiness checklist</Text>

        <Item done={seed === 'yes'} title="Was this wallet created from a seed phrase (12 or 24 words)?">
          <View className="mt-2 flex-row gap-2">
            {(['yes', 'no', 'unsure'] as const).map((v) => (
              <Button key={v} size="sm" variant={seed === v ? 'primary' : 'outline'} onPress={() => setSeed(v)}>
                {v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'Not sure'}
              </Button>
            ))}
          </View>
          {seed === 'yes' ? (
            <Note>
              Good. Solana&apos;s plan (Ed25519-PoKoS) lets seed-derived wallets prove ownership even after the curve is
              broken. Keep the seed phrase offline; it is what you will need.
            </Note>
          ) : seed === 'no' ? (
            <Note>
              That recovery path covers seed-derived keys only. Wallets created without a seed (some exchanges, MPC or
              raw key files) will need another route, such as a registered backup key, once the registry is live.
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
              {singleKey.map((h) => h.symbol ?? h.mint.slice(0, 4)).join(', ')}: their issuers have not moved control to
              a multisig. You can&apos;t fix this yourself; it&apos;s worth knowing who you depend on.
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
      </Card.Body>
    </Card>
  )
}

function Item({ done, title, children }: { done?: boolean; title: string; children?: React.ReactNode }) {
  const mark = done === undefined ? '•' : done ? '✓' : '○'
  const color = done === undefined ? '#8c8475' : done ? '#3cae9a' : '#c4962f'
  return (
    <View className="flex-row gap-3">
      <Text style={{ color, fontSize: 18, fontWeight: '700', width: 18 }}>{mark}</Text>
      <View className="flex-1">
        <Text className="font-medium text-foreground">{title}</Text>
        {children}
      </View>
    </View>
  )
}

const Note = ({ children }: { children: React.ReactNode }) => (
  <Text className="mt-1 text-sm leading-relaxed text-muted">{children}</Text>
)
