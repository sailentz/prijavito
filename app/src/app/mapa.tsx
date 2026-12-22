import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Body, Button, colors, Notice, Screen } from '@/components/ui';
import { municipalityStats, type MunicipalityStat } from '@/lib/api';
import { settings } from '@/lib/config';
import { S } from '@/lib/strings';

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((100 * part) / whole)}%` : '–');

/** Screen 9: this month's public numbers by municipality; the full map is on the website. */
export default function MapScreen() {
  const [rows, setRows] = useState<MunicipalityStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    municipalityStats().then(setRows).catch((e: Error) => setError(e.message));
  }, []);

  const latestMonth = rows?.[0]?.month;
  const current = rows?.filter((r) => r.month === latestMonth) ?? [];

  return (
    <Screen footer={<Button title={S.map.open} onPress={() => Linking.openURL(settings().websiteUrl)} />}>
      <Body quiet>{S.map.intro}</Body>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {!rows && !error ? <ActivityIndicator style={{ marginTop: 24 }} color={colors.accent} /> : null}
      {rows && current.length === 0 ? <Body quiet>{S.map.empty}</Body> : null}
      {current.length > 0 ? (
        <View style={{ marginTop: 12 }}>
          <View style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Text style={{ flex: 2, fontWeight: '600', color: colors.quiet }}>{S.map.municipality}</Text>
            <Text style={{ flex: 1, fontWeight: '600', color: colors.quiet, textAlign: 'right' }}>{S.map.reports}</Text>
            <Text style={{ flex: 1.4, fontWeight: '600', color: colors.quiet, textAlign: 'right' }}>{S.map.answered}</Text>
          </View>
          {current.map((r) => (
            <View key={r.municipality ?? '?'} style={{ flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <Text style={{ flex: 2, color: colors.ink }}>{r.municipality ?? '–'}</Text>
              <Text style={{ flex: 1, color: colors.ink, textAlign: 'right' }}>{r.reports}</Text>
              <Text style={{ flex: 1.4, color: colors.ink, textAlign: 'right' }}>{pct(r.answered, r.with_followup)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
