import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/components/ui';
import { loadSettings } from '@/lib/config';
import { DraftProvider } from '@/lib/draft';
import { configureNotifications } from '@/lib/notifications';
import { sweepLeftoverPhotos } from '@/lib/photo';
import { S } from '@/lib/strings';

configureNotifications();

/** Opens /pracenje/<id> when the user taps the 72-hour follow-up. */
function useFollowupRedirect() {
  useEffect(() => {
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/pracenje/')) router.push(url as never);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) open(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  useEffect(() => {
    loadSettings();
    // Cold start: no report is open, so any photo still on disk is a leftover.
    sweepLeftoverPhotos();
  }, []);
  useFollowupRedirect();

  return (
    <SafeAreaProvider>
      <DraftProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.accent,
            headerTitleStyle: { color: colors.ink },
            headerBackTitle: 'Nazad',
          }}
        >
          <Stack.Screen name="index" options={{ title: S.appName }} />
          <Stack.Screen name="uvod" options={{ headerShown: false }} />
          <Stack.Screen name="kamera" options={{ title: S.camera.take }} />
          <Stack.Screen name="slike" options={{ title: S.photos.title }} />
          <Stack.Screen name="detalji" options={{ title: S.details.title }} />
          <Stack.Screen name="opasno" options={{ title: S.danger.title }} />
          <Stack.Screen name="pregled" options={{ title: S.review.title }} />
          <Stack.Screen name="potvrda" options={{ title: S.appName, headerBackVisible: false, gestureEnabled: false }} />
          <Stack.Screen name="pracenje/[id]" options={{ title: S.followup.question }} />
          <Stack.Screen name="mapa" options={{ title: S.map.title }} />
          <Stack.Screen name="podesavanja" options={{ title: S.settings.title }} />
        </Stack>
      </DraftProvider>
    </SafeAreaProvider>
  );
}
