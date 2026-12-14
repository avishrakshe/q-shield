import Ionicons from '@expo/vector-icons/Ionicons'
import { type ComponentProps, type PropsWithChildren, type ReactNode, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  ScrollView,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'

import { QGRADE_API } from '@/features/qgrade/data-access/qgrade-api'
import { rise } from '@/features/ui/ui-motion'
import { UiPressable } from '@/features/ui/ui-pressable'
import { C, F, TAB_BAR_CLEARANCE } from '@/features/ui/ui-tokens'

export type IconName = ComponentProps<typeof Ionicons>['name']

/** Warm glow behind the top of every screen: the ember signature from the website hero. */
function EmberGlow() {
  return (
    <View pointerEvents="none" style={{ height: 420, left: 0, position: 'absolute', right: 0, top: 0 }}>
      <Svg height="100%" width="100%">
        <Defs>
          <RadialGradient cx="78%" cy="0%" id="g1" r="75%">
            <Stop offset="0" stopColor={C.accent} stopOpacity="0.22" />
            <Stop offset="0.55" stopColor={C.accent} stopOpacity="0.04" />
            <Stop offset="1" stopColor={C.bg} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient cx="0%" cy="10%" id="g2" r="60%">
            <Stop offset="0" stopColor={C.bad} stopOpacity="0.10" />
            <Stop offset="1" stopColor={C.bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect fill="url(#g1)" height="100%" width="100%" />
        <Rect fill="url(#g2)" height="100%" width="100%" />
      </Svg>
    </View>
  )
}

/** Full screen: large title header in the scroll content (no native header), ember glow, tab bar clearance. */
export function UiScreen({
  children,
  eyebrow,
  right,
  subtitle,
  title,
  scroll = true,
}: PropsWithChildren<{ eyebrow?: string; right?: ReactNode; subtitle?: string; title?: string; scroll?: boolean }>) {
  const insets = useSafeAreaInsets()
  const header = title ? (
    <Animated.View entering={rise(0)} style={{ gap: 6, marginBottom: 6 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : <View />}
        {right}
      </View>
      <Text style={{ color: C.fg, fontFamily: F.display, fontSize: 32, letterSpacing: -1.1, lineHeight: 36 }}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 15, lineHeight: 22 }}>{subtitle}</Text>
      ) : null}
    </Animated.View>
  ) : null
  const pad = {
    gap: 16,
    paddingBottom: TAB_BAR_CLEARANCE + insets.bottom,
    paddingHorizontal: 18,
    paddingTop: insets.top + 14,
  }
  return (
    <View style={{ backgroundColor: C.bg, flex: 1 }}>
      <EmberGlow />
      {scroll ? (
        <ScrollView
          contentContainerStyle={pad}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[pad, { flex: 1 }]}>
          {header}
          {children}
        </View>
      )}
    </View>
  )
}

export function Eyebrow({ children, color = C.accentSoft }: PropsWithChildren<{ color?: string }>) {
  return (
    <Text
      style={{
        color,
        fontFamily: F.medium,
        fontSize: 11.5,
        letterSpacing: 1.6,
        textTransform: 'uppercase',
      }}
    >
      {children}
    </Text>
  )
}

/** Card surface. `glow` adds a faint accent edge for the hero card of a screen. */
export function Panel({
  children,
  glow,
  style,
  delay = 0,
}: PropsWithChildren<{ glow?: boolean; style?: StyleProp<ViewStyle>; delay?: number }>) {
  return (
    <Animated.View
      entering={rise(0, delay)}
      style={[
        {
          backgroundColor: C.panel,
          borderColor: glow ? '#ff7a2f40' : C.line,
          borderRadius: 24,
          borderWidth: 1,
          gap: 12,
          padding: 18,
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  )
}

export function H2({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return (
    <Text style={[{ color: C.fg, fontFamily: F.displaySemi, fontSize: 19, letterSpacing: -0.4 }, style]}>
      {children}
    </Text>
  )
}

export function Body({
  children,
  muted = true,
  size = 14,
  style,
}: PropsWithChildren<{ muted?: boolean; size?: number; style?: StyleProp<TextStyle> }>) {
  return (
    <Text
      style={[
        { color: muted ? C.muted : C.fg, fontFamily: F.body, fontSize: size, lineHeight: Math.round(size * 1.5) },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function Mono({ children, color = C.fg, size = 13 }: PropsWithChildren<{ color?: string; size?: number }>) {
  return <Text style={{ color, fontFamily: 'monospace', fontSize: size }}>{children}</Text>
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function UiButton({
  children,
  disabled,
  icon,
  loading,
  onPress,
  size = 'md',
  style,
  variant = 'primary',
}: {
  children: ReactNode
  disabled?: boolean
  icon?: IconName
  loading?: boolean
  onPress?: () => void
  size?: 'sm' | 'md' | 'lg'
  style?: StyleProp<ViewStyle>
  variant?: BtnVariant
}) {
  const bg =
    variant === 'primary'
      ? C.accent
      : variant === 'secondary'
        ? C.panel2
        : variant === 'danger'
          ? '#e85a7122'
          : 'transparent'
  const fg = variant === 'primary' ? C.onAccent : variant === 'danger' ? C.bad : C.fg
  const h = size === 'lg' ? 56 : size === 'sm' ? 38 : 48
  const off = disabled || loading
  return (
    <UiPressable
      accessibilityRole="button"
      accessibilityState={{ busy: !!loading, disabled: !!off }}
      disabled={off}
      haptic={variant === 'primary' ? 'medium' : 'light'}
      onPress={onPress}
      style={[
        {
          alignItems: 'center',
          backgroundColor: bg,
          borderColor: variant === 'secondary' ? C.line : 'transparent',
          borderRadius: 999,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 8,
          height: h,
          justifyContent: 'center',
          opacity: disabled && !loading ? 0.45 : 1,
          paddingHorizontal: size === 'sm' ? 14 : 20,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : icon ? (
        <Ionicons color={fg} name={icon} size={size === 'sm' ? 15 : 18} />
      ) : null}
      {typeof children === 'string' ? (
        <Text
          style={{ color: fg, fontFamily: F.displaySemi, fontSize: size === 'sm' ? 13.5 : 15.5, letterSpacing: -0.2 }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </UiPressable>
  )
}

/** Shimmering placeholder block shown while data loads, shaped like what is coming. */
export function Skeleton({
  h = 16,
  w = '100%',
  r = 10,
  style,
}: {
  h?: number
  w?: number | `${number}%`
  r?: number
  style?: StyleProp<ViewStyle>
}) {
  const o = useSharedValue(0.35)
  useEffect(() => {
    o.set(withRepeat(withTiming(0.8, { duration: 850 }), -1, true))
  }, [o])
  const a = useAnimatedStyle(() => ({ opacity: o.value }))
  return <Animated.View style={[{ backgroundColor: C.panel3, borderRadius: r, height: h, width: w }, a, style]} />
}

/** CoinGecko logo with a monogram fallback, so a blocked or missing image never leaves a hole. */
/** Logos load through the Q-Grade proxy first (some networks block CoinGecko's image CDN), then directly. */
function logoSources(uri: string | null): string[] {
  if (!uri) return []
  return [`${QGRADE_API}/api/v1/img?u=${encodeURIComponent(uri)}`, uri]
}

export function TokenLogo({ uri, label, size = 40 }: { uri: string | null; label: string; size?: number }) {
  const [attempt, setAttempt] = useState(0)
  const src = logoSources(uri)[attempt]
  if (src)
    return (
      <Image
        key={src}
        onError={() => setAttempt((a) => a + 1)}
        source={{ headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) Q-Shield' }, uri: src }}
        style={{ backgroundColor: C.panel2, borderRadius: size / 2, height: size, width: size }}
      />
    )
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: '#ff7a2f1f',
        borderColor: '#ff7a2f40',
        borderRadius: size / 2,
        borderWidth: 1,
        height: size,
        justifyContent: 'center',
        width: size,
      }}
    >
      <Text style={{ color: C.accentSoft, fontFamily: F.display, fontSize: size * 0.36 }}>
        {label
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 2)
          .toUpperCase() || '?'}
      </Text>
    </View>
  )
}

export function Chip({
  children,
  color = C.muted,
  icon,
  onPress,
}: PropsWithChildren<{ color?: string; icon?: IconName; onPress?: () => void }>) {
  const inner = (
    <>
      {icon ? <Ionicons color={color} name={icon} size={13} /> : null}
      <Text style={{ color, fontFamily: F.medium, fontSize: 13 }}>{children}</Text>
    </>
  )
  const style: ViewStyle = {
    alignItems: 'center',
    backgroundColor: C.panel2,
    borderColor: C.line,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  }
  return onPress ? (
    <UiPressable haptic="select" onPress={onPress} style={style}>
      {inner}
    </UiPressable>
  ) : (
    <View style={style}>{inner}</View>
  )
}

export function KV({ k, v, color = C.fg }: { k: string; v: string; color?: string }) {
  return (
    <View
      style={{
        alignItems: 'center',
        borderBottomColor: C.lineSoft,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
      }}
    >
      <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 14 }}>{k}</Text>
      <Text style={{ color, fontFamily: 'monospace', fontSize: 13.5 }}>{v}</Text>
    </View>
  )
}

export function Callout({
  children,
  tone = 'watch',
  icon = 'information-circle-outline',
}: PropsWithChildren<{ tone?: 'good' | 'watch' | 'bad' | 'accent'; icon?: IconName }>) {
  const c = tone === 'accent' ? C.accent : C[tone]
  return (
    <View
      style={{
        backgroundColor: `${c}14`,
        borderColor: `${c}40`,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 10,
        padding: 12,
      }}
    >
      <Ionicons color={c} name={icon} size={18} style={{ marginTop: 1 }} />
      <Text style={{ color: C.fg, flex: 1, fontFamily: F.body, fontSize: 13.5, lineHeight: 20 }}>{children}</Text>
    </View>
  )
}

/** Section title with an optional action on the right ("See all"), like the Figma finance kits. */
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
        paddingHorizontal: 2,
      }}
    >
      <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 18, letterSpacing: -0.4 }}>{title}</Text>
      {action && onAction ? (
        <UiPressable haptic="select" hitSlop={10} onPress={onAction}>
          <Text style={{ color: C.accentSoft, fontFamily: F.medium, fontSize: 13 }}>{action}</Text>
        </UiPressable>
      ) : null}
    </View>
  )
}

/** Round action button with a caption under it (the "Receive / Send / Swap" row of wallet apps). */
export function QuickAction({
  icon,
  label,
  onPress,
  active,
}: {
  icon: IconName
  label: string
  onPress(): void
  active?: boolean
}) {
  return (
    <UiPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      haptic="select"
      onPress={onPress}
      scaleTo={0.92}
      style={{ alignItems: 'center', flex: 1, gap: 7 }}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: active ? C.accent : C.panel2,
          borderColor: active ? C.accent : C.line,
          borderRadius: 20,
          borderWidth: 1,
          height: 56,
          justifyContent: 'center',
          width: 56,
        }}
      >
        <Ionicons color={active ? C.onAccent : C.accentSoft} name={icon} size={23} />
      </View>
      <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 12 }}>{label}</Text>
    </UiPressable>
  )
}

/** Counts a number up from 0 on mount (expo ease-out), for hero figures. */
export function useCountUp(target: number | null | undefined, ms = 900): number {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (target === null || target === undefined || !Number.isFinite(target)) return
    let raf = 0
    const t0 = Date.now()
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / ms)
      setV(target * (1 - Math.pow(1 - p, 4)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}
