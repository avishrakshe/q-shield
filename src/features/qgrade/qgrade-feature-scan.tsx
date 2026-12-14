import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Clipboard from 'expo-clipboard'
import { useRouter } from 'expo-router'
import { type ComponentRef, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Keyboard, Text, TextInput, View } from 'react-native'
import Animated from 'react-native-reanimated'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { ensureNotificationPermission, registerWatchTask } from '@/features/qgrade/data-access/notifications'
import { authoritySignature, extractAddress, fetchIndex, fetchReport } from '@/features/qgrade/data-access/qgrade-api'
import {
  FREE_WATCH_LIMIT,
  addToWatchlist,
  removeFromWatchlist,
  usePro,
  useWatchlist,
} from '@/features/qgrade/data-access/watchlist'
import {
  QgradeUiExposedCarousel,
  QgradeUiIndexHero,
  QgradeUiIndexHeroSkeleton,
  QgradeUiTokenRow,
} from '@/features/qgrade/ui/qgrade-ui-index'
import {
  QgradeUiGradeBadge,
  QgradeUiReportCard,
  QgradeUiReportSkeleton,
} from '@/features/qgrade/ui/qgrade-ui-report-card'
import { Body, Callout, Chip, Panel, QuickAction, SectionHeader, UiButton, UiScreen } from '@/features/ui/ui-kit'
import { fadeIn, fadeOut, rise } from '@/features/ui/ui-motion'
import { UiPressable, tap } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'

function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <Svg height={size} viewBox="0 0 96 96" width={size}>
      <Defs>
        <LinearGradient id="bm" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor="#ffd08a" />
          <Stop offset="0.5" stopColor="#ff7a2f" />
          <Stop offset="1" stopColor="#e8556a" />
        </LinearGradient>
      </Defs>
      <Path
        d="M48 6 82 18v26c0 22-14.6 38.4-34 46C28.6 82.4 14 66 14 44V18L48 6Z"
        fill="#15110e"
        stroke="url(#bm)"
        strokeLinejoin="round"
        strokeWidth={6}
      />
      <Circle
        cx={48}
        cy={46}
        fill="none"
        r={14}
        stroke="url(#bm)"
        strokeDasharray="73 88"
        strokeLinecap="round"
        strokeWidth={7}
        transform="rotate(75 48 46)"
      />
      <Path d="M57 55 64 62" stroke="url(#bm)" strokeLinecap="round" strokeWidth={7} />
    </Svg>
  )
}

/** Shown while a report loads; the first look at a token pulls live CoinGecko data and can take ~20 s. */
function SlowHint() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const a = setTimeout(() => setStep(1), 4000)
    const b = setTimeout(() => setStep(2), 15000)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])
  const text = [
    'Reading authorities from Solana…',
    'Pulling security, holder and pool data from CoinGecko…',
    'First look at this token. Fresh data takes up to half a minute; after that it is cached.',
  ][step]
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, paddingHorizontal: 4 }}>
      <ActivityIndicator color={C.accent} size="small" />
      <Animated.Text
        entering={fadeIn()}
        key={step}
        style={{ color: C.muted, flex: 1, fontFamily: F.medium, fontSize: 13, lineHeight: 18 }}
      >
        {text}
      </Animated.Text>
    </View>
  )
}

export function QgradeFeatureScan() {
  const router = useRouter()
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [permission, requestPermission] = useCameraPermissions()
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  const watchlist = useWatchlist()
  const pro = usePro()
  const limitReached = !pro && watchlist.length >= FREE_WATCH_LIMIT
  const index = useQuery({ queryFn: fetchIndex, queryKey: ['qgrade-index'], retry: 2, staleTime: 60 * 60_000 })
  const report = useMutation({
    mutationFn: fetchReport,
    onError: () => tap('warning'),
    onSuccess: () => tap('success'),
  })

  function check(raw: string) {
    const mint = extractAddress(raw)
    if (!mint) {
      report.reset()
      setText(raw)
      return
    }
    Keyboard.dismiss()
    setScanning(false)
    setText(mint)
    report.mutate(mint)
  }

  function home() {
    report.reset()
    setText('')
  }

  async function toggleScanner() {
    if (!permission?.granted) {
      const p = await requestPermission()
      if (!p.granted) return
    }
    setScanning((s) => !s)
  }

  const invalid = text.trim().length > 0 && !extractAddress(text)
  const r = report.data
  const busy = report.isPending
  const showReport = busy || !!r || !!report.error
  const watched = r ? watchlist.some((w) => w.mint === r.asset) : false

  return (
    <UiScreen>
      {/* top bar */}
      <Animated.View
        entering={rise(0)}
        style={{ alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' }}
      >
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 9 }}>
          <BrandMark />
          <Text style={{ color: C.fg, fontFamily: F.display, fontSize: 20, letterSpacing: -0.6 }}>Q-Shield</Text>
        </View>
        <UiPressable
          accessibilityLabel="Watchlist"
          haptic="select"
          onPress={home}
          style={{
            alignItems: 'center',
            backgroundColor: C.panel2,
            borderColor: C.line,
            borderRadius: 16,
            borderWidth: 1,
            height: 42,
            justifyContent: 'center',
            width: 42,
          }}
        >
          <Ionicons color={C.fg} name="notifications-outline" size={19} />
          {watchlist.length ? (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: C.accent,
                borderRadius: 8,
                height: 16,
                justifyContent: 'center',
                minWidth: 16,
                position: 'absolute',
                right: 6,
                top: 6,
              }}
            >
              <Text style={{ color: C.onAccent, fontFamily: F.display, fontSize: 9.5 }}>{watchlist.length}</Text>
            </View>
          ) : null}
        </UiPressable>
      </Animated.View>

      <Animated.Text
        entering={rise(1)}
        style={{ color: C.fg, fontFamily: F.display, fontSize: 30, letterSpacing: -1.1, lineHeight: 34, marginTop: 4 }}
      >
        Is this token{'\n'}
        <Text style={{ color: C.accent }}>quantum-safe?</Text>
      </Animated.Text>

      {/* search */}
      <Animated.View entering={rise(2)}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: C.panel,
            borderColor: invalid ? C.bad : focused ? C.accent : C.line,
            borderRadius: 22,
            borderWidth: 1,
            flexDirection: 'row',
            gap: 8,
            paddingLeft: 16,
            paddingRight: 7,
            paddingVertical: 7,
          }}
        >
          <Ionicons color={focused ? C.accent : C.faint} name="search" size={18} />
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onBlur={() => setFocused(false)}
            onChangeText={setText}
            onFocus={() => setFocused(true)}
            onSubmitEditing={() => check(text)}
            placeholder="Paste a token address or link"
            placeholderTextColor={C.faint}
            ref={input}
            returnKeyType="search"
            selectionColor={C.accent}
            style={{ color: C.fg, flex: 1, fontFamily: F.medium, fontSize: 15, height: 44 }}
            value={text}
          />
          {text && !busy ? (
            <UiPressable accessibilityLabel="Clear" hitSlop={8} onPress={home} style={{ padding: 6 }}>
              <Ionicons color={C.faint} name="close-circle" size={20} />
            </UiPressable>
          ) : null}
          <UiPressable
            accessibilityLabel="Check token"
            disabled={!text.trim() || invalid || busy}
            haptic="medium"
            onPress={() => check(text)}
            style={{
              alignItems: 'center',
              backgroundColor: C.accent,
              borderRadius: 16,
              height: 44,
              justifyContent: 'center',
              opacity: !text.trim() || invalid ? 0.4 : 1,
              width: 44,
            }}
          >
            {busy ? (
              <ActivityIndicator color={C.onAccent} size="small" />
            ) : (
              <Ionicons color={C.onAccent} name="arrow-forward" size={20} />
            )}
          </UiPressable>
        </View>
        {invalid ? (
          <Animated.Text
            entering={fadeIn()}
            style={{ color: C.bad, fontFamily: F.medium, fontSize: 12.5, marginLeft: 6, marginTop: 6 }}
          >
            That doesn&apos;t contain a Solana address.
          </Animated.Text>
        ) : null}
      </Animated.View>

      {/* quick actions */}
      <Animated.View entering={rise(3)} style={{ flexDirection: 'row', gap: 6 }}>
        <QuickAction
          icon="clipboard-outline"
          label="Paste"
          onPress={async () => {
            const s = await Clipboard.getStringAsync()
            if (s) check(s)
          }}
        />
        <QuickAction active={scanning} icon="qr-code-outline" label="Scan QR" onPress={toggleScanner} />
        <QuickAction icon="pie-chart-outline" label="My wallet" onPress={() => router.navigate('/exposure')} />
        <QuickAction icon="key-outline" label="PQ backup" onPress={() => router.navigate('/backup')} />
      </Animated.View>

      {scanning ? (
        <Animated.View
          entering={rise(0)}
          exiting={fadeOut}
          style={{ borderColor: C.line, borderRadius: 24, borderWidth: 1, height: 300, overflow: 'hidden' }}
        >
          <CameraView
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            facing="back"
            onBarcodeScanned={({ data }) => {
              if (!extractAddress(data)) return
              tap('success')
              check(data)
            }}
            style={{ flex: 1 }}
          />
          <View
            pointerEvents="none"
            style={{
              borderColor: C.accent,
              borderRadius: 26,
              borderWidth: 2,
              bottom: 56,
              left: 64,
              position: 'absolute',
              right: 64,
              top: 56,
            }}
          />
          <Text
            style={{
              bottom: 16,
              color: C.fg,
              fontFamily: F.medium,
              fontSize: 13,
              left: 0,
              position: 'absolute',
              right: 0,
              textAlign: 'center',
            }}
          >
            Point at a token address QR code
          </Text>
        </Animated.View>
      ) : null}

      {showReport ? (
        <>
          <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
            <Chip icon="arrow-back" onPress={home}>
              Home
            </Chip>
            {r && !busy ? (
              <Chip
                color={watched ? C.accent : C.fg}
                icon={watched ? 'notifications' : 'notifications-outline'}
                onPress={async () => {
                  if (watched) return removeFromWatchlist(r.asset)
                  if (limitReached) return tap('warning')
                  addToWatchlist({ mint: r.asset, symbol: r.symbol, grade: r.grade, holders: authoritySignature(r) })
                  tap('success')
                  await ensureNotificationPermission()
                  await registerWatchTask()
                }}
              >
                {watched ? 'Watching' : limitReached ? `Watchlist full (${FREE_WATCH_LIMIT})` : 'Watch'}
              </Chip>
            ) : null}
          </View>

          {busy ? (
            <Animated.View entering={fadeIn()} exiting={fadeOut} style={{ gap: 12 }}>
              <SlowHint />
              <QgradeUiReportSkeleton />
            </Animated.View>
          ) : report.error ? (
            <Animated.View entering={rise(0)} style={{ gap: 10 }}>
              <Callout icon="cloud-offline-outline" tone="bad">
                {report.error.message}
              </Callout>
              {report.variables ? (
                <UiButton icon="refresh" onPress={() => report.mutate(report.variables!)} variant="secondary">
                  Try again
                </UiButton>
              ) : null}
            </Animated.View>
          ) : r ? (
            <QgradeUiReportCard key={r.asset} report={r} />
          ) : null}
        </>
      ) : (
        <>
          {index.data ? (
            <QgradeUiIndexHero data={index.data} />
          ) : index.isPending ? (
            <QgradeUiIndexHeroSkeleton />
          ) : null}

          {watchlist.length ? (
            <>
              <SectionHeader title="Your watchlist" />
              <Panel delay={160} style={{ gap: 0, paddingVertical: 6 }}>
                {watchlist.map((w, i) => (
                  <UiPressable
                    haptic="select"
                    key={w.mint}
                    onPress={() => check(w.mint)}
                    style={{
                      alignItems: 'center',
                      borderTopColor: C.lineSoft,
                      borderTopWidth: i ? 1 : 0,
                      flexDirection: 'row',
                      gap: 12,
                      paddingVertical: 11,
                    }}
                  >
                    <Ionicons color={C.accentSoft} name="notifications-outline" size={18} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 15 }}>
                        {w.symbol ?? `${w.mint.slice(0, 4)}…${w.mint.slice(-4)}`}
                      </Text>
                      <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>
                        {w.checkedAt ? `Checked ${new Date(w.checkedAt).toLocaleDateString()}` : 'Not checked yet'}
                      </Text>
                    </View>
                    <QgradeUiGradeBadge grade={w.grade} size="sm" />
                  </UiPressable>
                ))}
                <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5, paddingVertical: 8 }}>
                  {pro ? 'Seeker Pro · unlimited' : `${watchlist.length} of ${FREE_WATCH_LIMIT} free slots`} · alerts
                  when a grade drops or an authority moves
                </Text>
              </Panel>
            </>
          ) : null}

          {index.data?.exposed.length ? (
            <>
              <SectionHeader title="Most exposed" />
              <Body size={13} style={{ marginTop: -8, paddingHorizontal: 2 }}>
                The biggest tokens a single key can take over.
              </Body>
              <QgradeUiExposedCarousel items={index.data.exposed} onPick={check} />
            </>
          ) : null}

          {index.data?.safest.length ? (
            <>
              <SectionHeader title="Safest blue chips" />
              <Panel delay={220} style={{ gap: 0, paddingVertical: 4 }}>
                {index.data.safest.slice(0, 6).map((a, i) => (
                  <QgradeUiTokenRow a={a} first={i === 0} index={i} key={a.mint} onPress={() => check(a.mint)} />
                ))}
              </Panel>
            </>
          ) : null}

          {index.data?.shared.length ? (
            <>
              <SectionHeader title="Shared control" />
              <Panel delay={260} style={{ gap: 0, paddingVertical: 4 }}>
                {index.data.shared.slice(0, 4).map((a, i) => (
                  <QgradeUiTokenRow a={a} first={i === 0} index={i} key={a.mint} onPress={() => check(a.mint)} />
                ))}
              </Panel>
            </>
          ) : null}

          {index.error && !index.data ? (
            <Callout icon="cloud-offline-outline" tone="watch">
              Can&apos;t load the live index right now. You can still check any token above.
            </Callout>
          ) : null}

          {index.data ? (
            <Text style={{ color: C.faint, fontFamily: F.medium, fontSize: 11, textAlign: 'center' }}>
              {index.data.attribution}
            </Text>
          ) : null}
        </>
      )}
    </UiScreen>
  )
}
