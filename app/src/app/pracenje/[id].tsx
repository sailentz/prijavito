import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { buildReminderEmail, formatDateTimeSr, getViolation } from '@prijavi/shared';
import { Body, Button, Label, Notice, Screen, Title } from '@/components/ui';
import { settings } from '@/lib/config';
import { openMail } from '@/lib/mail';
import { cancelFollowup } from '@/lib/notifications';
import { getProfile, getReport, type LocalReport } from '@/lib/storage';
import { S } from '@/lib/strings';
import { answerFollowup } from '@/lib/sync';

/** Screen 8: the 72-hour question, and the one-tap reminder email. */
export default function Followup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<LocalReport | null>(null);
  const cfg = settings();

  useEffect(() => {
    getReport(id).then((r) => setReport(r ?? null));
  }, [id]);

  if (!report) return <Screen><Body quiet>{id}</Body></Screen>;

  const answer = async (a: 'replied' | 'officer_came' | 'no_reply') => {
    await answerFollowup(report.id, a);
    await cancelFollowup(report.notificationId);
    setReport({ ...report, followup: a });
  };

  const sendReminder = async () => {
    const profile = await getProfile();
    const message = buildReminderEmail({
      id: report.id,
      sentAt: new Date(report.sentAt ?? report.createdAt),
      address: report.address,
      municipality: report.municipality,
      signer: { name: profile.name, phone: profile.phone },
      to: cfg.to,
      cc: cfg.cc,
    });
    await openMail(message, []);
  };

  const sent = report.status === 'sent';
  const hoursSince = report.sentAt ? (Date.now() - Date.parse(report.sentAt)) / 3600_000 : 0;

  return (
    <Screen>
      <Title>{getViolation(report.violation)?.label ?? report.violation}</Title>
      <Body>
        {report.address}
        {report.municipality ? `, ${report.municipality}` : ''}
      </Body>
      <Body quiet>
        {report.id} · {formatDateTimeSr(new Date(report.sentAt ?? report.createdAt))}
      </Body>

      {sent ? (
        <View style={{ marginTop: 20 }}>
          <Label>{S.followup.question}</Label>
          {report.followup !== 'unanswered' ? (
            <Notice tone="ok">{`${S.followup.thanks} ${S.home.followup[report.followup]}.`}</Notice>
          ) : hoursSince < cfg.followupHours ? (
            <Body quiet>{S.followup.tooEarly(cfg.followupHours)}</Body>
          ) : null}
          <View style={{ gap: 10, marginTop: 8 }}>
            <Button kind={report.followup === 'replied' ? 'primary' : 'secondary'} title={S.followup.replied} onPress={() => answer('replied')} />
            <Button kind={report.followup === 'officer_came' ? 'primary' : 'secondary'} title={S.followup.officerCame} onPress={() => answer('officer_came')} />
            <Button kind={report.followup === 'no_reply' ? 'primary' : 'secondary'} title={S.followup.noReply} onPress={() => answer('no_reply')} />
          </View>
        </View>
      ) : null}

      {report.followup === 'no_reply' ? (
        <View style={{ marginTop: 24 }}>
          <Label>{S.followup.reminderTitle}</Label>
          <Body quiet>{S.followup.reminderBody}</Body>
          <Button title={S.followup.reminderButton} onPress={sendReminder} />
        </View>
      ) : null}

      {sent ? (
        <Button
          kind="secondary"
          style={{ marginTop: 24 }}
          title={S.followup.verify}
          onPress={() => Linking.openURL(`${cfg.websiteUrl}/provera/${report.id}`)}
        />
      ) : null}
    </Screen>
  );
}
