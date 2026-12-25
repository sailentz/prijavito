import { Blur, Canvas, Group, Image as SkiaImage, RoundedRect, rect, rrect, useImage } from '@shopify/react-native-skia';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { boxAt, tapBox, type BlurBox } from '@prijavi/shared';
import { Body, Button, colors, Notice, Screen } from '@/components/ui';
import { useDraft } from '@/lib/draft';
import { findFacesToBlur } from '@/lib/faces';
import { blurPhoto, type RawPhoto } from '@/lib/photo';
import { S } from '@/lib/strings';

/** What the screen knows about one photo. Keyed by the photo's file. */
interface PhotoFaces {
  /** Found by the phone; always blurred, can't be removed. */
  auto: BlurBox[];
  /** Added by the user's taps; a tap on one removes it. */
  manual: BlurBox[];
  status: 'searching' | 'done' | 'failed';
}

/**
 * Screen 3b: faces are blurred automatically (always on). The user sees the
 * result, can tap any face the phone missed, and only blurred photos go on.
 * "Dalje" bakes the blur into the files and deletes the unblurred originals.
 */
export default function PhotoCheck() {
  const { draft, update } = useDraft();
  const [faces, setFaces] = useState<Record<string, PhotoFaces>>({});
  const [selected, setSelected] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search each photo that hasn't been cleaned yet, one after another.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const p of draft.photos) {
        if (cancelled) return;
        if (faces[p.uri]) continue;
        if (p.cleaned) {
          setFaces((f) => ({ ...f, [p.uri]: { auto: [], manual: [], status: 'done' } }));
          continue;
        }
        setFaces((f) => ({ ...f, [p.uri]: { auto: [], manual: [], status: 'searching' } }));
        const found = await findFacesToBlur(p.uri);
        if (cancelled) return;
        setFaces((f) => ({
          ...f,
          [p.uri]: { auto: found.ok ? found.boxes : [], manual: f[p.uri]?.manual ?? [], status: found.ok ? 'done' : 'failed' },
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.photos]);

  if (draft.photos.length === 0) return <Redirect href="/" />;

  const index = Math.min(selected, draft.photos.length - 1);
  const photo = draft.photos[index];
  const state = faces[photo.uri];
  const searching = draft.photos.some((p) => (faces[p.uri]?.status ?? 'searching') === 'searching');

  const tap = (x: number, y: number, aspect: number) => {
    setFaces((f) => {
      const cur = f[photo.uri];
      if (!cur || cur.status === 'searching') return f;
      const hit = boxAt(cur.manual, x, y);
      const manual = hit >= 0 ? cur.manual.filter((_, i) => i !== hit) : [...cur.manual, tapBox(x, y, aspect)];
      return { ...f, [photo.uri]: { ...cur, manual } };
    });
  };

  const next = async () => {
    setSaving(true);
    setError(null);
    try {
      const cleaned: RawPhoto[] = [];
      for (const p of draft.photos) {
        const st = faces[p.uri];
        if (!st || st.status === 'searching') throw new Error('still searching');
        // Already-cleaned photos only get the new taps; the rest get everything.
        const boxes = p.cleaned ? st.manual : [...st.auto, ...st.manual];
        cleaned.push(p.cleaned && boxes.length === 0 ? p : await blurPhoto(p, boxes));
      }
      // The baked photos start fresh on this screen if the user comes back.
      const keep: Record<string, PhotoFaces> = {};
      for (const p of cleaned) keep[p.uri] = { auto: [], manual: [], status: 'done' };
      setFaces(keep);
      update({ photos: cleaned });
      router.push('/detalji');
    } catch {
      setError(S.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button title={S.photos.next} onPress={next} disabled={searching} busy={saving} />}>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Body>{S.photos.intro}</Body>

      {draft.photos.length > 1 ? (
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 12 }}>
          {draft.photos.map((p, i) => (
            <Pressable
              key={p.uri}
              accessibilityRole="button"
              accessibilityLabel={S.photos.photoN(i + 1)}
              onPress={() => setSelected(i)}
              style={{ borderWidth: 2, borderColor: i === index ? colors.accent : 'transparent', borderRadius: 10 }}
            >
              <Image source={{ uri: p.uri }} style={{ width: 56, height: 56, borderRadius: 8 }} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ height: 12 }} />
      )}

      <PhotoEditor
        key={photo.uri}
        uri={photo.uri}
        boxes={state ? [...state.auto, ...state.manual] : []}
        manual={state?.manual ?? []}
        onTap={tap}
      />

      <View style={{ marginTop: 10 }}>
        {!state || state.status === 'searching' ? (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <ActivityIndicator />
            <Body quiet>{S.photos.searching}</Body>
          </View>
        ) : state.status === 'failed' ? (
          <Notice>{S.photos.failed}</Notice>
        ) : (
          <Body quiet>{state.auto.length > 0 ? S.photos.found(state.auto.length) : S.photos.none}</Body>
        )}
        {state && state.manual.length > 0 ? <Body quiet>{S.photos.manual(state.manual.length)}</Body> : null}
      </View>
    </Screen>
  );
}

/** One photo with the blur shown as it will be sent. Taps report where (0..1). */
function PhotoEditor({
  uri, boxes, manual, onTap,
}: {
  uri: string;
  boxes: BlurBox[];
  manual: BlurBox[];
  onTap: (x: number, y: number, aspect: number) => void;
}) {
  const image = useImage(uri);
  const [width, setWidth] = useState(0);
  const aspect = image ? image.width() / image.height() : 4 / 3;
  const height = width / aspect;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {image && width > 0 ? (
        <Pressable
          accessibilityHint={S.photos.tapHint}
          onPress={(e) => onTap(e.nativeEvent.locationX / width, e.nativeEvent.locationY / height, aspect)}
        >
          <Canvas style={{ width, height, borderRadius: 10 }}>
            <SkiaImage image={image} x={0} y={0} width={width} height={height} fit="fill" />
            {boxes.map((b, i) => {
              const r = rect(b.x * width, b.y * height, b.width * width, b.height * height);
              const radius = Math.min(r.width, r.height) * 0.3;
              const sigma = Math.max(4, Math.max(r.width, r.height) / 5);
              return (
                <Group key={i} clip={rrect(r, radius, radius)}>
                  <SkiaImage image={image} x={0} y={0} width={width} height={height} fit="fill">
                    <Blur blur={sigma} mode="clamp" />
                  </SkiaImage>
                </Group>
              );
            })}
            {manual.map((b, i) => (
              <RoundedRect
                key={`m${i}`}
                x={b.x * width}
                y={b.y * height}
                width={b.width * width}
                height={b.height * height}
                r={Math.min(b.width * width, b.height * height) * 0.3}
                color="white"
                style="stroke"
                strokeWidth={2}
              />
            ))}
          </Canvas>
        </Pressable>
      ) : (
        <View style={{ height: 240, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      )}
    </View>
  );
}
