import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Body, Button, Field, Label, Notice, Screen } from '@/components/ui';
import { SOURCE_URL } from '@prijavi/shared';
import { forgetReports } from '@/lib/api';
import { settings } from '@/lib/config';
import { getDeviceKey, resetDeviceKey } from '@/lib/device';
import { forgetIosKey } from '@/lib/integrity';
import { cancelFollowup } from '@/lib/notifications';
import { getEditToken, getProfile, listReports, saveProfile, wipeLocal } from '@/lib/storage';
import { S } from '@/lib/strings';

export default function SettingsScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const web = settings().websiteUrl;

  useEffect(() => {
    getProfile().then((p) => {
      setName(p.name);
      setPhone(p.phone);
    });
  }, []);

  const save = async () => {
    await saveProfile({ name: name.trim(), phone: phone.trim() });
    setSaved(true);
  };

  const deleteAll = async () => {
    try {
      const reports = await listReports();
      const withTokens = [];
      for (const r of reports) {
        const token = await getEditToken(r.id);
        if (token) withTokens.push({ id: r.id, editToken: token });
        await cancelFollowup(r.notificationId);
      }
      await forgetReports(await getDeviceKey(), withTokens);
      await wipeLocal();
      await forgetIosKey();
      await resetDeviceKey();
      Alert.alert(S.settings.deleted);
      router.replace('/uvod');
    } catch (e) {
      setError(e instanceof Error ? e.message : S.errors.generic);
    }
  };

  return (
    <Screen>
      <Label>{S.settings.signer}</Label>
      <Body quiet>{S.onboarding.signerBody}</Body>
      <Field label={S.onboarding.name} value={name} onChangeText={(t) => { setName(t); setSaved(false); }} />
      <Field label={S.onboarding.phone} value={phone} onChangeText={(t) => { setPhone(t); setSaved(false); }} keyboardType="phone-pad" />
      <Button title={S.settings.save} onPress={save} />
      {saved ? <Notice tone="ok">{S.settings.saved}</Notice> : null}

      <View style={{ gap: 10, marginTop: 28 }}>
        <Button kind="secondary" title={S.settings.privacy} onPress={() => Linking.openURL(`${web}/privatnost`)} />
        <Button kind="secondary" title={S.settings.terms} onPress={() => Linking.openURL(`${web}/uslovi`)} />
        <Button kind="secondary" title={S.settings.source} onPress={() => Linking.openURL(SOURCE_URL)} />
      </View>

      <View style={{ marginTop: 36 }}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Button
          kind="secondary"
          title={S.settings.delete}
          onPress={() =>
            Alert.alert(S.settings.delete, S.settings.deleteConfirm, [
              { text: S.settings.cancel, style: 'cancel' },
              { text: S.settings.deleteYes, style: 'destructive', onPress: deleteAll },
            ])
          }
        />
      </View>
    </Screen>
  );
}
