import * as Haptics from 'expo-haptics'
import type { PropsWithChildren } from 'react'
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)
const SPRING = { damping: 18, mass: 0.6, stiffness: 320 }

export function tap(kind: 'light' | 'medium' | 'select' | 'success' | 'warning' = 'light') {
  if (kind === 'select') return void Haptics.selectionAsync().catch(() => undefined)
  if (kind === 'success')
    return void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
  if (kind === 'warning')
    return void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined)
  void Haptics.impactAsync(
    kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
  ).catch(() => undefined)
}

/** A pressable that springs down a little under the finger and ticks the haptic motor. */
export function UiPressable({
  children,
  haptic = 'light',
  onPress,
  scaleTo = 0.97,
  style,
  ...rest
}: PropsWithChildren<
  Omit<PressableProps, 'style'> & {
    haptic?: 'light' | 'medium' | 'select' | false
    scaleTo?: number
    style?: StyleProp<ViewStyle>
  }
>) {
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <AnimatedPressable
      {...rest}
      onPress={(e) => {
        if (haptic) tap(haptic)
        onPress?.(e)
      }}
      onPressIn={() => {
        scale.set(withSpring(scaleTo, SPRING))
      }}
      onPressOut={() => {
        scale.set(withSpring(1, SPRING))
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  )
}
