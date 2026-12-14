import '../global.css'
// defines the background watchlist task at module scope, so Android can run it while the app is closed
import '@/features/qgrade/data-access/notifications'

import {
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
  InterTight_700Bold,
  useFonts,
} from '@expo-google-fonts/inter-tight'
import { Tabs } from 'expo-router/js-tabs'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { Uniwind } from 'uniwind'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { UiTabBar } from '@/features/ui/ui-tab-bar'
import { C } from '@/features/ui/ui-tokens'

// Q-Shield is dark-only, like q-grade.vercel.app
Uniwind.setTheme('dark')

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    InterTight_400Regular,
    InterTight_500Medium,
    InterTight_600SemiBold,
    InterTight_700Bold,
  })
  const ready = fontsLoaded || !!fontError

  // Expo Router hides the splash on the next animation frame, but drops that frame if the root
  // remounts first and never retries; the splash then stays on top and swallows every tap.
  useEffect(() => {
    if (ready) SplashScreen.hide()
  }, [ready])

  if (!ready) return null
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        animation: 'fade',
        headerShown: false,
        sceneStyle: { backgroundColor: C.bg },
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <UiTabBar {...props} />}
    >
      <Tabs.Screen name="scan" options={{ title: 'Scan' }} />
      <Tabs.Screen name="exposure" options={{ title: 'Exposure' }} />
      <Tabs.Screen name="backup" options={{ title: 'Backup' }} />
      <Tabs.Screen name="(wallet)" options={{ href: null, title: 'Wallet' }} />
      <Tabs.Screen name="tools" options={{ title: 'Wallet' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  )
}
