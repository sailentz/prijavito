import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Body, Button, Screen, Title } from '@/components/ui';
import { settings } from '@/lib/config';
import { S } from '@/lib/strings';

/** Screen 5, serious types only: call the police while the car is there. */
export default function Danger() {
  const phone = settings().policePhone;
  return (
    <Screen>
      <Title>{S.danger.title}</Title>
      <Body>{S.danger.body}</Body>
      <View style={{ gap: 12, marginTop: 16 }}>
        <Button kind="big" title={S.danger.call(phone)} onPress={() => Linking.openURL(`tel:${phone}`)} />
        <Button kind="secondary" title={S.danger.continue} onPress={() => router.push('/pregled')} />
      </View>
    </Screen>
  );
}
