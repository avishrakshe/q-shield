import { useMutation } from '@tanstack/react-query'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Clipboard from 'expo-clipboard'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Input } from 'heroui-native/input'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { authoritySignature, extractAddress, fetchReport } from '@/features/qgrade/data-access/qgrade-api'
import { ensureNotificationPermission, registerWatchTask } from '@/features/qgrade/data-access/notifications'
import { FREE_WATCH_LIMIT, addToWatchlist, usePro, useWatchlist } from '@/features/qgrade/data-access/watchlist'
import { QgradeUiReportCard } from '@/features/qgrade/ui/qgrade-ui-report-card'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

const EXAMPLES: [string, string][] = [
  ['USDC', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'],
  ['JUP', 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'],
  ['BONK', 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'],
]

export function QgradeFeatureScan() {
  const [text, setText] = useState('')
  const [scanning, setScanning] = useState(false)
  const [permission, requestPermission] = useCameraPermissions()
  const watchlist = useWatchlist()
  const pro = usePro()
  const limitReached = !pro && watchlist.length >= FREE_WATCH_LIMIT
  const report = useMutation({ mutationFn: fetchReport })

  function check(input: string) {
    const mint = extractAddress(input)
    if (!mint) {
      report.reset()
      setText(input)
      return
    }
    setText(mint)
    report.mutate(mint)
  }

  const invalid = text.trim().length > 0 && !extractAddress(text)
  const r = report.data

  return (
    <ShellUiPage>
      <Card className="gap-3 p-4">
        <Card.Body className="gap-3">
          <Card.Title className="text-xl font-bold">Check a token</Card.Title>
          <Card.Description className="leading-relaxed">
            Paste or scan a token address. Q-Shield shows who can mint, freeze or rewrite it, and whether those keys could move to
            post-quantum protection.
          </Card.Description>
          <Input
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setText}
            onSubmitEditing={() => check(text)}
            placeholder="Token mint address or link"
            value={text}
          />
          {invalid ? <Text className="text-xs text-red-500">That doesn&apos;t contain a Solana address.</Text> : null}
          <View className="flex-row gap-2">
            <Button className="flex-1" isDisabled={!text.trim() || report.isPending} onPress={() => check(text)}>
              {report.isPending ? 'Checking…' : 'Check'}
            </Button>
            <Button
              variant="outline"
              onPress={async () => {
                const s = await Clipboard.getStringAsync()
                if (s) check(s)
              }}
            >
              Paste
            </Button>
            <Button
              variant="outline"
              onPress={async () => {
                if (!permission?.granted) {
                  const p = await requestPermission()
                  if (!p.granted) return
                }
                setScanning((s) => !s)
              }}
            >
              {scanning ? 'Close' : 'Scan QR'}
            </Button>
          </View>
          {scanning ? (
            <View style={{ borderRadius: 16, height: 260, overflow: 'hidden' }}>
              <CameraView
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                facing="back"
                onBarcodeScanned={({ data }) => {
                  if (!extractAddress(data)) return
                  setScanning(false)
                  check(data)
                }}
                style={{ flex: 1 }}
              />
            </View>
          ) : null}
          {!r && !report.isPending ? (
            <View className="flex-row flex-wrap gap-2">
              <Text className="text-xs text-muted">Try:</Text>
              {EXAMPLES.map(([label, mint]) => (
                <Pressable key={mint} onPress={() => check(mint)}>
                  <Text className="text-xs text-blue-500">{label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </Card.Body>
      </Card>

      {report.isPending ? (
        <View className="items-center gap-2 py-6">
          <ActivityIndicator />
          <Text className="text-sm text-muted">Reading the chain of control and CoinGecko security data…</Text>
        </View>
      ) : null}
      {report.error ? <Text className="text-sm text-red-500">{report.error.message}</Text> : null}
      {r ? (
        <>
          <Button
            variant="outline"
            isDisabled={watchlist.some((w) => w.mint === r.asset) || limitReached}
            onPress={async () => {
              addToWatchlist({ mint: r.asset, symbol: r.symbol, grade: r.grade, holders: authoritySignature(r) })
              await ensureNotificationPermission()
              await registerWatchTask()
            }}
          >
            {watchlist.some((w) => w.mint === r.asset)
              ? 'On your watchlist'
              : limitReached
                ? `Free watchlist is full (${FREE_WATCH_LIMIT}). Seeker owners get Pro.`
                : 'Watch for authority or grade changes'}
          </Button>
          <QgradeUiReportCard report={r} />
        </>
      ) : null}
    </ShellUiPage>
  )
}
