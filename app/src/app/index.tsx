import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatDateTimeSr, getViolation } from '@prijavi/shared';
import { Body, Button, colors, Label, Screen } from '@/components/ui';
import { useDraft } from '@/lib/draft';
import { getProfile, listReports, type LocalReport } from '@/lib/storage';
import { retryPending } from '@/lib/sync';
import { S } from '@/lib/strings';

export default function Home() {
  const [reports, setReports] = useState<LocalReport[]>([]);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const { reset } = useDraft();

  useFocusEffect(
    useCallback(() => {
      getProfile().then((p) => setOnboarded(p.onboarded));
      retryPending().finally(() => listReports().then(setReports));
    }, []),
  );

  if (onboarded === false) return <Redirect href="/uvod" />;

  return (
    <Screen>
      <Button
        kind="big"
        title={S.home.report}
        onPress={() => {
          reset();
          router.push('/kamera');
        }}
      />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 24 }}>
        <Button kind="secondary" title={S.home.map} onPress={() => router.push('/mapa')} style={{ flex: 1 }} />
        <Button kind="secondary" title={S.home.settings} onPress={() => router.push('/podesavanja')} style={{ flex: 1 }} />
      </View>

      <Label>{S.home.myReports}</Label>
      {reports.length === 0 ? <Body quiet>{S.home.none}</Body> : null}
      {reports.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => router.push(`/pracenje/${r.id}`)}
          style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}
        >
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>
            {getViolation(r.violation)?.label ?? r.violation}
          </Text>
          <Text style={{ fontSize: 14, color: colors.quiet, marginTop: 2 }}>
            {r.address}
            {r.municipality ? `, ${r.municipality}` : ''} · {formatDateTimeSr(new Date(r.sentAt ?? r.createdAt))}
          </Text>
          <Text style={{ fontSize: 14, color: r.status === 'sent' ? colors.ink : colors.quiet, marginTop: 2 }}>
            {r.id} · {statusText(r)}
          </Text>
        </Pressable>
      ))}
    </Screen>
  );
}

function statusText(r: LocalReport): string {
  if (r.status === 'cancelled') return S.home.statusCancelled;
  if (r.status === 'registered') return S.home.statusRegistered;
  return r.followup === 'unanswered' ? S.home.followupPending : S.home.followup[r.followup];
}
