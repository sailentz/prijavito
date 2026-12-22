import { useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Checkbox, colors, Field, Screen, Title } from '@/components/ui';
import { settings } from '@/lib/config';
import { ensureLocationPermission } from '@/lib/location';
import { ensureNotificationPermission } from '@/lib/notifications';
import { saveProfile } from '@/lib/storage';
import { S } from '@/lib/strings';

/** First launch: three short cards, optional sign-off, consent, permissions. */
export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [, requestCamera] = useCameraPermissions();
  const cards = S.onboarding.cards;

  if (step < cards.length) {
    const card = cards[step];
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ marginTop: 48 }}>
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 16, marginBottom: 24 }}>{S.appName}</Text>
          <Title>{card.title}</Title>
          <Body>{card.body}</Body>
        </View>
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
            {cards.map((_, i) => (
              <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.accent : colors.line }} />
            ))}
          </View>
          <Button title={S.onboarding.next} onPress={() => setStep(step + 1)} />
        </View>
      </SafeAreaView>
    );
  }

  const finish = async () => {
    setBusy(true);
    try {
      await requestCamera();
      await ensureLocationPermission();
      await ensureNotificationPermission();
    } finally {
      await saveProfile({ name: name.trim(), phone: phone.trim(), consented: true, onboarded: true });
      setBusy(false);
      router.replace('/');
    }
  };

  return (
    <Screen
      footer={<Button title={S.onboarding.start} onPress={finish} disabled={!consent} busy={busy} />}
    >
      <View style={{ height: 32 }} />
      <Title>{S.onboarding.signerTitle}</Title>
      <Body quiet>{S.onboarding.signerBody}</Body>
      <Field label={S.onboarding.name} value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
      <Field label={S.onboarding.phone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />

      <Title>{S.onboarding.permissionsTitle}</Title>
      <Body quiet>{S.onboarding.permissionsBody}</Body>

      <Checkbox checked={consent} onToggle={() => setConsent(!consent)} label={S.onboarding.consent} />
      <Button
        kind="secondary"
        title={S.onboarding.privacyLink}
        onPress={() => Linking.openURL(`${settings().websiteUrl}/privatnost`)}
      />
    </Screen>
  );
}
