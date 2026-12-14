import { Stack } from 'expo-router/stack'

import { C } from '@/features/ui/ui-tokens'

export default function Layout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: C.bg }, gestureEnabled: true, headerShown: false }}>
      <Stack.Screen name="index" options={{ title: 'My exposure' }} />
    </Stack>
  )
}
