import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Clipboard from 'expo-clipboard'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { useState } from 'react'
import { Alert, Linking, Text, View } from 'react-native'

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
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { formatError } from '@/features/wallet/util/format-error'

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
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pq-backup-key', owner] }),
  })
  const commit = useMutation({
    mutationFn: () =>
      commitOnDevnet({
        owner: owner!,
        key: key.data!,
        exists: !!record.data,
        getTransactionSigner: wallet.getTransactionSigner,
      }),
    onSuccess: async (s) => {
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
    <ShellUiPage>
      <Card className="gap-3 p-4">
        <Card.Body className="gap-2">
          <Text className="text-xs font-semibold uppercase tracking-widest text-amber-600">Devnet demo</Text>
          <Card.Title className="text-xl font-bold">Post-quantum backup key</Card.Title>
          <Card.Description className="leading-relaxed">
            Solana plans a PQ Key Registry (mainnet target 31 March 2027) where each account can commit to a
            post-quantum backup key. This screen rehearses that flow on Q-Grade&apos;s own devnet program. It is not the
            official registry and it does not protect mainnet funds.
          </Card.Description>
        </Card.Body>
      </Card>

      {!owner ? (
        <WalletUiConnectButton connect={wallet.connect} size="lg">
          Connect wallet
        </WalletUiConnectButton>
      ) : (
        <>
          <Step n={1} title="Generate an ML-DSA-44 key on this phone" done={!!key.data}>
            {key.data ? (
              <>
                <Line k="Scheme" v="ML-DSA-44 (FIPS 204)" />
                <Line k="Public key" v={`${key.data.publicKey.length} bytes`} />
                <Line k="Self-test (sign + verify)" v={key.data.selfTest ? 'passed' : 'FAILED'} />
                <Line k="Commitment (SHA-256)" v={`${commitmentHex(key.data).slice(0, 16)}…`} />
                <Text className="text-xs leading-relaxed text-muted">
                  Only the 32-byte seed is stored, in Android Keystore-backed secure storage on this device. The key
                  never leaves the phone unless you export it.
                </Text>
                <Button
                  size="sm"
                  variant="outline"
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
                >
                  {showSeed ? 'Hide seed' : 'Export seed…'}
                </Button>
                {showSeed ? (
                  <View className="gap-2 rounded-xl bg-red-500/10 p-3">
                    <Text selectable className="font-mono text-xs text-foreground">
                      {key.data.seedHex}
                    </Text>
                    <Button size="sm" variant="ghost" onPress={() => Clipboard.setStringAsync(key.data!.seedHex)}>
                      Copy (clear your clipboard after)
                    </Button>
                  </View>
                ) : null}
              </>
            ) : (
              <Button isDisabled={gen.isPending} onPress={() => gen.mutate()}>
                {gen.isPending ? 'Generating…' : 'Generate backup key'}
              </Button>
            )}
            {gen.error ? <Text className="text-sm text-red-500">{formatError(gen.error)}</Text> : null}
          </Step>

          <Step n={2} title="Commit it on devnet with your wallet" done={!!committed}>
            {!onDevnet ? (
              <>
                <Text className="text-sm text-muted">
                  The registry demo runs on devnet. Your wallet is set to {cluster.label}.
                </Text>
                <Button variant="outline" onPress={() => setCluster('solana:devnet' as never)}>
                  Switch to Devnet
                </Button>
              </>
            ) : committed ? (
              <Text className="text-sm text-foreground">
                Recorded. The devnet account holds your commitment {record.data!.commitmentHex.slice(0, 12)}…
              </Text>
            ) : (
              <>
                <Text className="text-sm leading-relaxed text-muted">
                  {record.data
                    ? 'You already have a commitment on devnet. Committing again rotates it to this key.'
                    : 'Your wallet signs one transaction that stores the 32-byte commitment (a small refundable devnet deposit).'}
                </Text>
                <Button isDisabled={!key.data || commit.isPending} onPress={() => commit.mutate()}>
                  {commit.isPending ? 'Waiting for wallet…' : record.data ? 'Rotate commitment' : 'Commit with wallet'}
                </Button>
              </>
            )}
            {commit.error ? (
              <Text className="text-sm text-red-500">
                {formatError(commit.error)}
                {/insufficient|debit/i.test(formatError(commit.error)) ? ' Get devnet SOL from faucet.solana.com.' : ''}
              </Text>
            ) : null}
            {sig ? (
              <Text className="text-sm text-blue-500" onPress={() => Linking.openURL(explorerTx(sig))}>
                View transaction on Solana Explorer ↗
              </Text>
            ) : null}
          </Step>
        </>
      )}
    </ShellUiPage>
  )
}

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <Card.Body className="gap-3">
        <View className="flex-row items-center gap-2">
          <Text style={{ color: done ? '#3cae9a' : '#c4962f', fontWeight: '800' }}>{done ? '✓' : n}</Text>
          <Text className="flex-1 text-base font-semibold text-foreground">{title}</Text>
        </View>
        {children}
      </Card.Body>
    </Card>
  )
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-sm text-muted">{k}</Text>
      <Text className="font-mono text-sm text-foreground">{v}</Text>
    </View>
  )
}
