import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { S } from './strings';

const CHANNEL = 'followup';

export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Praćenje prijava',
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => undefined);
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Schedules the follow-up question on the phone itself (no push server).
 * Tapping it opens /pracenje/<id>.
 */
export async function scheduleFollowup(id: string, hours: number): Promise<string | undefined> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: S.followup.notificationTitle,
        body: S.followup.notificationBody(id, hours),
        data: { url: `/pracenje/${id}` },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.round(hours * 3600),
        channelId: Platform.OS === 'android' ? CHANNEL : undefined,
      },
    });
  } catch {
    return undefined;
  }
}

export async function cancelFollowup(notificationId?: string): Promise<void> {
  if (notificationId) await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => undefined);
}
