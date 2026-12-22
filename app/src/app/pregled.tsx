import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native';
import { Body, Button, Checkbox, colors, Label, Notice, Screen } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { settings } from '@/lib/config';
import { useDraft, type Prepared } from '@/lib/draft';
import { openMail } from '@/lib/mail';
import { S } from '@/lib/strings';
import { markSent } from '@/lib/sync';

/** Screen 6: prepares the report (stamp, fingerprint, register) and shows the email. */
export default function Review() {
  const { draft, prepare } = useDraft();
  const [prepared, setPrepared] = useState<Prepared | null>(draft.prepared ?? null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [fallbackNote, setFallbackNote] = useState(false);
  const cfg = settings();

  const run = () => {
    setError(null);
    prepare()
      .then(setPrepared)
      .catch((e) => setError(e instanceof ApiError ? e.message : S.errors.generic));
  };

  useEffect(() => {
    if (!prepared) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (draft.photos.length === 0) return <Redirect href="/" />;

  const ageMin = (Date.now() - draft.photos[0].takenAt) / 60_000;
  const stale = ageMin > cfg.staleMinutes;

  const send = async () => {
    if (!prepared) return;
    setSending(true);
    try {
      const { outcome, usedFallback } = await openMail(prepared.message, prepared.attachments);
      if (outcome === 'sent') {
        await markSent(prepared.id);
        router.replace({ pathname: '/potvrda', params: { id: prepared.id, done: '1' } });
      } else if (outcome === 'unknown') {
        setFallbackNote(usedFallback);
        router.push({ pathname: '/potvrda', params: { id: prepared.id, fallback: usedFallback ? '1' : '0' } });
      }
      // 'not_sent' (iOS cancel or draft): stay here, the user can try again.
    } catch {
      setError(S.errors.generic);
    } finally {
      setSending(false);
    }
  };

  if (!prepared) {
    return (
      <Screen footer={error ? <Button title="Pokušaj ponovo" onPress={run} /> : undefined}>
        {error ? (
          <Notice tone="error">{error}</Notice>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 48, gap: 12 }}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Body quiet>{S.review.preparing}</Body>
          </View>
        )}
      </Screen>
    );
  }

  const m = prepared.message;
  return (
    <Screen
      footer={
        <>
          <Checkbox checked={confirmed} onToggle={() => setConfirmed(!confirmed)} label={S.review.confirm} />
          <Button title={S.review.send} onPress={send} disabled={!confirmed} busy={sending} />
        </>
      }
    >
      {stale ? <Notice>{S.review.stale(cfg.staleMinutes)}</Notice> : null}
      {fallbackNote ? <Notice>{S.review.noMail}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Label>{S.review.to}</Label>
      <Body>{m.to.join(', ')}</Body>
      <Label>{S.review.cc}</Label>
      <Body>{m.cc.join(', ')}</Body>
      <Label>{S.review.subject}</Label>
      <Body>{m.subject}</Body>

      <ScrollView horizontal style={{ marginVertical: 12 }} contentContainerStyle={{ gap: 8 }}>
        {prepared.attachments.map((uri) => (
          <Image key={uri} source={{ uri }} style={{ width: 120, height: 90, borderRadius: 8 }} />
        ))}
      </ScrollView>
      <Body quiet>{S.review.attachments(prepared.attachments.length)}</Body>

      <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, marginTop: 8 }}>
        <Text selectable style={{ fontSize: 14, lineHeight: 20, color: colors.ink }}>{m.body}</Text>
      </View>
    </Screen>
  );
}
