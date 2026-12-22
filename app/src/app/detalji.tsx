import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { formatDateTimeSr, getViolation, VIOLATIONS } from '@prijavi/shared';
import { Body, Button, Chip, Field, Label, Notice, Screen } from '@/components/ui';
import { ApiError, geocode } from '@/lib/api';
import { useDraft } from '@/lib/draft';
import { S } from '@/lib/strings';

/** Screen 4: violation type, address (filled from GPS, editable), plate, note. */
export default function Details() {
  const { draft, update } = useDraft();
  const first = draft.photos[0];
  const [looking, setLooking] = useState(!draft.address);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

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

      <Field
        label={S.details.plate}
        value={draft.plate}
        onChangeText={(plate) => update({ plate })}
        placeholder={S.details.platePlaceholder}
        autoCapitalize="characters"
        autoCorrect={false}
      />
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
