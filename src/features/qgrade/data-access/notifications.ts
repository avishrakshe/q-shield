import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { Platform } from 'react-native'

import { checkWatchlist, describeChange, type WatchChange } from '@/features/qgrade/data-access/watchlist'

export const WATCH_TASK = 'q-shield-watchlist-check'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('watchlist', {
      importance: AndroidImportance.DEFAULT,
      name: 'Watchlist alerts',
    })
  }
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  return (await Notifications.requestPermissionsAsync()).granted
}

export async function notify(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({ content: { body, title }, trigger: null })
}

export async function notifyChanges(changes: WatchChange[]) {
  for (const c of changes) {
    const { title, body } = describeChange(c)
    await notify(title, body)
  }
}

/** Check the watchlist now (also what the background task runs). */
export async function runWatchCheck(): Promise<WatchChange[]> {
  const changes = await checkWatchlist()
  if (changes.length) await notifyChanges(changes)
  return changes
}

// Must be defined at module scope so Android can run it while the app is in the background.
TaskManager.defineTask(WATCH_TASK, async () => {
  try {
    await runWatchCheck()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

/** Android WorkManager runs it at most every ~15 minutes, when the OS allows. */
export async function registerWatchTask() {
  const status = await BackgroundTask.getStatusAsync()
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false
  if (!(await TaskManager.isTaskRegisteredAsync(WATCH_TASK))) {
    await BackgroundTask.registerTaskAsync(WATCH_TASK, { minimumInterval: 15 })
  }
  return true
}
