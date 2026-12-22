import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Body, Button, Notice, Screen, Title } from '@/components/ui';
import { settings } from '@/lib/config';
import { useDraft } from '@/lib/draft';
import { openMail } from '@/lib/mail';
import { S } from '@/lib/strings';
import { markCancelled, markSent } from '@/lib/sync';

/** Screen 7: after the mail app. Asks on Android; shows thanks when sent. */
export default function Confirm() {
  const params = useLocalSearchParams<{ id: string; done?: string; fallback?: string }>();
  const { draft, reset } = useDraft();
  const [done, setDone] = useState(params.done === '1');
  const [busy, setBusy] = useState(false);

  const finish = () => {
    reset();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  if (done) {
    return (
      <Screen footer={<Button title={S.confirm.home} onPress={finish} />}>
        <View style={{ height: 32 }} />
        <Title>{S.confirm.done}</Title>
        <Body>{S.confirm.doneBody(settings().followupHours)}</Body>
        <Body quiet>{params.id}</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      {params.fallback === '1' ? <Notice>{S.review.noMail}</Notice> : null}
      <Title>{S.confirm.title}</Title>
      <View style={{ gap: 12, marginTop: 12 }}>
        <Button
          title={S.confirm.yes}
          busy={busy}
          onPress={async () => {
            setBusy(true);
            await markSent(params.id);
            setBusy(false);
            setDone(true);
          }}
        />
        {draft.prepared ? (
          <Button
            kind="secondary"
            title={S.confirm.retry}
            onPress={() => openMail(draft.prepared!.message, draft.prepared!.attachments)}
          />
        ) : null}
        <Button
          kind="secondary"
          title={S.confirm.no}
          onPress={async () => {
            await markCancelled(params.id);
            finish();
          }}
        />
      </View>
    </Screen>
  );
}
