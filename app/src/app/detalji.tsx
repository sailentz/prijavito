import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { formatDateTimeSr, formatPlate, getViolation, VIOLATIONS } from '@prijavi/shared';
import { Body, Button, Chip, Field, Label, Notice, Screen } from '@/components/ui';
import { ApiError, geocode } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { recognizePlates } from '@/lib/plateRecognition';
import { S } from '@/lib/strings';

/** Screen 4: violation type, address (filled from GPS, editable), plate, note. */
export default function Details() {
  const { draft, update } = useDraft();
  const first = draft.photos[0];
  const [looking, setLooking] = useState(!draft.address);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [plates, setPlates] = useState<string[]>([]);
  const [readingPlate, setReadingPlate] = useState(false);
  const [plateFromPhoto, setPlateFromPhoto] = useState(false);

  // Read the plate from the photos, on the phone, while the address loads.
  useEffect(() => {
    if (!first || draft.plate) return;
    setReadingPlate(true);
    recognizePlates(draft.photos.map((p) => p.uri))
      .then((found) => {
        setPlates(found);
        if (found.length === 1) {
          update({ plate: found[0] });
          setPlateFromPhoto(true);
        }
      })
      .finally(() => setReadingPlate(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!first || draft.address) return;
    geocode(first.lat, first.lon)
      .then((g) => {
        if (!g.inside) {
          setBlocked(true);
          setError(S.errors.outside);
          return;
        }
        const address = [g.street, g.housenumber].filter(Boolean).join(' ');
        update({ address, municipality: g.municipality ?? '' });
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : S.errors.generic))
      .finally(() => setLooking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!first) return <Redirect href="/" />;

  const next = () => {
    if (!draft.violation) return setError(S.details.pickType);
    if (!draft.address.trim()) return setError(S.details.needAddress);
    router.push(getViolation(draft.violation)?.serious ? '/opasno' : '/pregled');
  };

  return (
    <Screen footer={<Button title={S.details.next} onPress={next} disabled={blocked || looking} />}>
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Label>{S.details.title}</Label>
      <View style={{ marginBottom: 16 }}>
        {VIOLATIONS.map((v) => (
          <Chip key={v.id} label={v.label} selected={draft.violation === v.id} onPress={() => update({ violation: v.id })} />
        ))}
      </View>

      {looking ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 16 }}>
          <ActivityIndicator />
          <Body quiet>{S.details.lookingUp}</Body>
        </View>
      ) : (
        <>
          <Field
            label={S.details.address}
            value={draft.address}
            onChangeText={(address) => update({ address })}
            placeholder={S.details.addressPlaceholder}
          />
          {draft.municipality ? <Body quiet>{`${S.details.municipality}: ${draft.municipality}`}</Body> : null}
        </>
      )}
      <Body quiet>{`${S.details.time}: ${formatDateTimeSr(new Date(first.takenAt))}`}</Body>
      <View style={{ height: 12 }} />

      {plates.length > 1 && !draft.plate ? (
        <View style={{ marginBottom: 8 }}>
          <Body quiet>{S.details.platePick}</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {plates.map((p) => (
              <Chip
                key={p}
                label={p}
                selected={draft.plate === p}
                onPress={() => {
                  update({ plate: p });
                  setPlateFromPhoto(true);
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
      <Field
        label={S.details.plate}
        value={draft.plate}
        onChangeText={(plate) => {
          update({ plate });
          setPlateFromPhoto(false);
        }}
        onEndEditing={() => draft.plate && update({ plate: formatPlate(draft.plate) })}
        placeholder={readingPlate ? S.details.plateReading : S.details.platePlaceholder}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {plateFromPhoto && draft.plate ? <Notice>{S.details.plateDetected}</Notice> : null}
      <Field
        label={S.details.note}
        value={draft.note}
        onChangeText={(note) => update({ note })}
        multiline
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />
    </Screen>
  );
}
