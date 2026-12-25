import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { distanceMeters } from '@prijavi/shared';
import { Body, Button, colors, Notice, Screen } from '@/components/ui';
import { settings } from '@/lib/config';
import { useDraft } from '@/lib/draft';
import { ensureLocationPermission, type Fix } from '@/lib/location';
import { deletePhotos, type RawPhoto } from '@/lib/photo';
import { S } from '@/lib/strings';

/** Screen 3: in-app camera only, 1–4 photos, each tagged with the current GPS fix. */
export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const { draft, update } = useDraft();
  const [fix, setFix] = useState<Fix | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cfg = settings();

  // Keep a live GPS fix while the camera is open.
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      if (!(await ensureLocationPermission())) {
        setMessage(S.errors.noGps);
        return;
      }
      const s = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Highest, timeInterval: 1000, distanceInterval: 0 },
        (l) =>
          setFix({
            lat: l.coords.latitude,
            lon: l.coords.longitude,
            accuracy: l.coords.accuracy ?? 9999,
            heading: l.coords.heading ?? null,
            mocked: l.mocked === true,
            at: l.timestamp,
          }),
      );
      if (cancelled) s.remove();
      else sub = s;
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  if (!permission) return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  if (!permission.granted) {
    return (
      <Screen>
        <Body>{S.camera.noPermission}</Body>
        <Button
          title={permission.canAskAgain ? S.onboarding.allow : S.camera.openSettings}
          onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
        />
      </Screen>
    );
  }

  const photos = draft.photos;
  const full = photos.length >= cfg.maxPhotos;
  const fixOk = !!fix && !fix.mocked && fix.accuracy <= cfg.maxAccuracyMeters;

  const take = async () => {
    if (!camera.current || !fix) return;
    if (fix.mocked) return setMessage(S.errors.mocked);
    setBusy(true);
    setMessage(null);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.9, shutterSound: false });
      const photo: RawPhoto = {
        uri: pic.uri, width: pic.width, height: pic.height, takenAt: Date.now(),
        lat: fix.lat, lon: fix.lon, accuracy: fix.accuracy,
      };
      const first = photos[0];
      if (first) {
        if (photo.takenAt - first.takenAt > cfg.photoWindowMinutes * 60_000) {
          setMessage(S.camera.tooLate);
          return;
        }
        if (distanceMeters(first, photo) > cfg.photoMaxSpreadMeters) {
          setMessage(S.camera.tooFar);
          return;
        }
      }
      update({ photos: [...photos, photo] });
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    const worst = Math.max(...photos.map((p) => p.accuracy));
    if (worst > cfg.maxAccuracyMeters) {
      setMessage(S.errors.lowAccuracy(Math.round(worst)));
      return;
    }
    router.push('/slike');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }} edges={['bottom']}>
      <View style={{ flex: 1 }}>
        <CameraView ref={camera} style={{ flex: 1 }} facing="back" mute animateShutter />
        <View style={{ position: 'absolute', top: 12, left: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, padding: 10 }}>
          <Text style={{ color: '#fff', fontSize: 15, lineHeight: 20 }}>{S.camera.hint}</Text>
          <Text style={{ color: fixOk ? '#9be7a1' : '#ffd27a', fontSize: 13, marginTop: 6 }}>
            {!fix ? S.camera.locating : fix.mocked ? S.errors.mocked : `GPS ±${Math.round(fix.accuracy)} m`}
          </Text>
        </View>
      </View>

      <View style={{ backgroundColor: colors.bg, padding: 16, gap: 10 }}>
        {message ? <Notice tone="error">{message}</Notice> : null}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {photos.map((p, i) => (
            <Pressable
              key={p.uri}
              accessibilityLabel={`${S.camera.retake} ${i + 1}`}
              onLongPress={() => {
                deletePhotos([p.uri]);
                update({ photos: photos.filter((_, j) => j !== i) });
              }}
            >
              <Image source={{ uri: p.uri }} style={{ width: 56, height: 56, borderRadius: 8 }} />
            </Pressable>
          ))}
          <Text style={{ color: colors.quiet, marginLeft: 'auto' }}>
            {S.camera.counter(Math.min(photos.length + (full ? 0 : 1), cfg.maxPhotos), cfg.maxPhotos)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title={S.camera.take} onPress={take} disabled={full || !fix} busy={busy} style={{ flex: 1 }} />
          <Button kind="secondary" title={S.camera.next} onPress={next} disabled={photos.length === 0} style={{ flex: 1 }} />
        </View>
      </View>
    </SafeAreaView>
  );
}
