import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Alert, Linking, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { notify } from '@/features/qgrade/data-access/notifications'
import {
  commitOnDevnet,
  commitmentHex,
  explorerTx,
  generateBackupKey,
  loadBackupKey,
  useBackupRecord,
} from '@/features/qgrade/data-access/pq-backup'
import {
  Body,
  Callout,
  Eyebrow,
  H2,
  type IconName,
  KV,
  Panel,
  SectionHeader,
  UiButton,
  UiScreen,
} from '@/features/ui/ui-kit'
import { rise } from '@/features/ui/ui-motion'
import { tap } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'

const HOW: [IconName, string, string][] = [
  [
    'hardware-chip-outline',
    'Generate on the phone',
    'An ML-DSA-44 key (NIST FIPS 204), the lattice signature scheme built to survive quantum computers.',
  ],
  [
    'finger-print-outline',
    'Commit with your wallet',
    'Only a 32-byte SHA-256 commitment goes onchain. The key itself never leaves this device.',
  ],
  [
    'shield-checkmark-outline',
    'Recover if Ed25519 breaks',
    'When the real registry ships, a committed backup key is how an account proves it is yours after Q-Day.',
  ],
]

export function QgradeFeatureBackup() {
  const wallet = useMobileWallet()
  const { cluster, setCluster } = useAppCluster()
  const owner = wallet.account?.address
  const qc = useQueryClient()
  const record = useBackupRecord(owner)
  const key = useQuery({ enabled: !!owner, queryFn: () => loadBackupKey(owner!), queryKey: ['pq-backup-key', owner] })
  const [showSeed, setShowSeed] = useState(false)
  const [sig, setSig] = useState<string | null>(null)

  const gen = useMutation({
    mutationFn: () => generateBackupKey(owner!),
    onSuccess: () => {
      tap('success')
      return qc.invalidateQueries({ queryKey: ['pq-backup-key', owner] })
    },
  })
  const commit = useMutation({
    mutationFn: () =>
      commitOnDevnet({
        owner: owner!,
        key: key.data!,
        exists: !!record.data,
        getTransactionSigner: wallet.getTransactionSigner,
      }),
    onError: () => tap('warning'),
    onSuccess: async (s) => {
      tap('success')
      setSig(s)
      await qc.invalidateQueries({ queryKey: ['pq-backup-record', owner] })
      await notify(
        'Backup key committed',
        'Your post-quantum backup key commitment is recorded on the Q-Grade devnet registry.',
      )
    },
  })

  const onDevnet = cluster.id === 'solana:devnet'
  const committed = record.data && key.data && record.data.commitmentHex === commitmentHex(key.data)

  return (
    <UiScreen
      eyebrow="Devnet rehearsal"
      subtitle="Solana plans a PQ Key Registry (mainnet target 31 March 2027) where each account can commit to a post-quantum backup key. Rehearse that flow here on Q-Grade's own devnet program."
      title="Post-quantum backup"
    >
      <Callout icon="flask-outline" tone="watch">
        This is not the official registry and it does not protect mainnet funds. It shows exactly how the real flow will
        feel.
      </Callout>

      {!owner ? (
        <>
          <Panel glow style={{ gap: 14 }}>
            <H2>Connect to start</H2>
            <Body>
              Your wallet signs one devnet transaction. The backup key itself is generated and kept on this phone.
            </Body>
            <WalletUiConnectButton connect={wallet.connect} size="lg">
              Connect wallet
            </WalletUiConnectButton>
          </Panel>
          <SectionHeader title="How it works" />
          {HOW.map(([icon, title, body], i) => (
            <Panel delay={80 + i * 60} key={title} style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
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
        </>
      ) : (
        <View>
          <Step done={!!key.data} first n={1} title="Generate an ML-DSA-44 key on this phone">
            {key.data ? (
              <>
                <View>
                  <KV k="Scheme" v="ML-DSA-44 · FIPS 204" />
                  <KV k="Public key" v={`${key.data.publicKey.length} bytes`} />
                  <KV
                    color={key.data.selfTest ? C.good : C.bad}
                    k="Self-test (sign + verify)"
                    v={key.data.selfTest ? 'passed' : 'FAILED'}
                  />
                  <KV k="Commitment" v={`${commitmentHex(key.data).slice(0, 14)}…`} />
                </View>
                <Body size={12.5}>
                  Only the 32-byte seed is stored, in Android Keystore-backed secure storage. The key never leaves the
                  phone unless you export it.
                </Body>
                <UiButton
                  icon={showSeed ? 'eye-off-outline' : 'download-outline'}
                  onPress={() =>
                    showSeed
                      ? setShowSeed(false)
                      : Alert.alert(
                          'Export backup seed?',
                          'Anyone who sees this seed can rebuild your backup key. Write it down offline. Never paste it into a website or chat.',
                          [
                            { style: 'cancel', text: 'Cancel' },
                            { onPress: () => setShowSeed(true), style: 'destructive', text: 'Show seed' },
                          ],
                        )
                  }
                  size="sm"
                  variant="secondary"
                >
                  {showSeed ? 'Hide seed' : 'Export seed…'}
                </UiButton>
                {showSeed ? (
                  <Animated.View
                    entering={rise(0)}
                    style={{
                      backgroundColor: '#e85a7114',
                      borderColor: '#e85a7144',
                      borderRadius: 14,
                      borderWidth: 1,
                      gap: 8,
                      padding: 12,
                    }}
                  >
                    <Text selectable style={{ color: C.fg, fontFamily: 'monospace', fontSize: 12, lineHeight: 18 }}>
                      {key.data.seedHex}
                    </Text>
                    <UiButton
                      icon="copy-outline"
                      onPress={() => Clipboard.setStringAsync(key.data!.seedHex)}
                      size="sm"
                      variant="ghost"
                    >
                      Copy (clear your clipboard after)
                    </UiButton>
                  </Animated.View>
                ) : null}
              </>
            ) : (
              <UiButton icon="key-outline" loading={gen.isPending} onPress={() => gen.mutate()}>
                {gen.isPending ? 'Generating…' : 'Generate backup key'}
              </UiButton>
            )}
            {gen.error ? (
              <Callout icon="alert-circle-outline" tone="bad">
                {formatError(gen.error)}
              </Callout>
            ) : null}
          </Step>

          <Step done={!!committed} last n={2} title="Commit it on devnet with your wallet">
            {!onDevnet ? (
              <>
                <Body>The registry demo runs on devnet. Your wallet is set to {cluster.label}.</Body>
                <UiButton
                  icon="swap-horizontal"
                  onPress={() => setCluster('solana:devnet' as never)}
                  variant="secondary"
                >
                  Switch to Devnet
                </UiButton>
              </>
            ) : committed ? (
              <Callout icon="shield-checkmark" tone="good">
                Recorded. The devnet account holds your commitment {record.data!.commitmentHex.slice(0, 12)}…
              </Callout>
            ) : (
              <>
                <Body>
                  {record.data
                    ? 'You already have a commitment on devnet. Committing again rotates it to this key.'
                    : 'Your wallet signs one transaction that stores the 32-byte commitment (a small refundable devnet deposit).'}
                </Body>
                <UiButton
                  disabled={!key.data}
                  icon="create-outline"
                  loading={commit.isPending}
                  onPress={() => commit.mutate()}
                >
                  {commit.isPending ? 'Waiting for wallet…' : record.data ? 'Rotate commitment' : 'Commit with wallet'}
                </UiButton>
              </>
            )}
            {commit.error ? (
              <Callout icon="alert-circle-outline" tone="bad">
                {formatError(commit.error)}
                {/insufficient|debit/i.test(formatError(commit.error)) ? ' Get devnet SOL from faucet.solana.com.' : ''}
              </Callout>
            ) : null}
            {sig ? (
              <UiButton icon="open-outline" onPress={() => Linking.openURL(explorerTx(sig))} size="sm" variant="ghost">
                View on Solana Explorer
              </UiButton>
            ) : null}
          </Step>
        </View>
      )}
    </UiScreen>
  )
}

/** Vertical stepper: a numbered node on a rail, so the two steps read as one flow. */
function Step({
  n,
  title,
  done,
  first,
  last,
  children,
}: {
  n: number
  title: string
  done: boolean
  first?: boolean
  last?: boolean
  children: React.ReactNode
}) {
  const color = done ? C.good : C.accent
  return (
    <Animated.View entering={rise(n, 60)} style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', width: 30 }}>
        <View style={{ backgroundColor: first ? 'transparent' : C.line, height: 18, width: 2 }} />
        <View
          style={{
            alignItems: 'center',
            backgroundColor: done ? `${C.good}22` : '#ff7a2f1f',
            borderColor: color,
            borderRadius: 15,
            borderWidth: 1.5,
            height: 30,
            justifyContent: 'center',
            width: 30,
          }}
        >
          {done ? (
            <Ionicons color={C.good} name="checkmark" size={16} />
          ) : (
            <Text style={{ color, fontFamily: F.display, fontSize: 13 }}>{n}</Text>
          )}
        </View>
        <View style={{ backgroundColor: last ? 'transparent' : C.line, flex: 1, width: 2 }} />
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 14, paddingTop: 12 }}>
        <Panel style={{ gap: 12 }}>
          <Eyebrow color={color}>{done ? 'Done' : `Step ${n}`}</Eyebrow>
          <H2 style={{ fontSize: 17, marginTop: -6 }}>{title}</H2>
          {children}
        </Panel>
      </View>
    </Animated.View>
  )
}
