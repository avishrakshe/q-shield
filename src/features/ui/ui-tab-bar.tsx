import Ionicons from '@expo/vector-icons/Ionicons'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { useEffect, useState } from 'react'
import { Keyboard, Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { type IconName } from '@/features/ui/ui-kit'
import { tap } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'

/** The tabs we show, in order; any other route (the template's hidden wallet stack) stays off the bar. */
const TABS: { name: string; label: string; icon: IconName; iconOn: IconName }[] = [
  { name: 'scan', label: 'Scan', icon: 'scan-outline', iconOn: 'scan' },
  { name: 'exposure', label: 'Exposure', icon: 'pie-chart-outline', iconOn: 'pie-chart' },
  { name: 'backup', label: 'Backup', icon: 'key-outline', iconOn: 'key' },
  { name: 'tools', label: 'Wallet', icon: 'wallet-outline', iconOn: 'wallet' },
  { name: 'settings', label: 'Settings', icon: 'options-outline', iconOn: 'options' },
]
const SPRING = { damping: 20, mass: 0.7, stiffness: 260 }

export function UiTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const [width, setWidth] = useState(0)
  const [hidden, setHidden] = useState(false)
  const focusedName = state.routes[state.index]?.name
  const active = Math.max(
    0,
    TABS.findIndex((t) => t.name === focusedName),
  )
  const slot = width / TABS.length
  const x = useSharedValue(0)

  useEffect(() => {
    x.set(withSpring(active * slot, SPRING))
  }, [active, slot, x])
  useEffect(() => {
    const s = Keyboard.addListener('keyboardDidShow', () => setHidden(true))
    const h = Keyboard.addListener('keyboardDidHide', () => setHidden(false))
    return () => {
      s.remove()
      h.remove()
    }
  }, [])

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  if (hidden) return null

  return (
    <View
      pointerEvents="box-none"
      style={{ bottom: Math.max(insets.bottom, 10) + 6, left: 14, position: 'absolute', right: 14 }}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width - 12)}
        style={{
          backgroundColor: '#15110ef2',
          borderColor: C.line,
          borderRadius: 30,
          borderWidth: 1,
          elevation: 18,
          flexDirection: 'row',
          height: 66,
          padding: 6,
          shadowColor: '#000',
          shadowOffset: { height: 10, width: 0 },
          shadowOpacity: 0.5,
          shadowRadius: 24,
        }}
      >
        {width > 0 ? (
          <Animated.View
            style={[
              {
                backgroundColor: '#ff7a2f1f',
                borderColor: '#ff7a2f55',
                borderRadius: 24,
                borderWidth: 1,
                bottom: 6,
                left: 6,
                position: 'absolute',
                top: 6,
                width: slot,
              },
              pill,
            ]}
          />
        ) : null}
        {TABS.map((t, i) => {
          const route = state.routes.find((r) => r.name === t.name)
          if (!route) return null
          const focused = i === active
          return (
            <Pressable
              accessibilityLabel={t.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              key={t.name}
              onLongPress={() => emitter.emit({ target: route.key, type: 'tabLongPress' })}
              onPress={() => {
                const event = emitter.emit({ canPreventDefault: true, target: route.key, type: 'tabPress' })
                if (!focused && !event.defaultPrevented) {
                  tap('select')
                  navigateToTab(route.key)
                }
              }}
              style={{ alignItems: 'center', flex: 1, gap: 3, justifyContent: 'center' }}
            >
              <Ionicons color={focused ? C.accent : C.faint} name={focused ? t.iconOn : t.icon} size={21} />
              <Text
                style={{
                  color: focused ? C.fg : C.faint,
                  fontFamily: focused ? F.displaySemi : F.medium,
                  fontSize: 10.5,
                  letterSpacing: 0.1,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
