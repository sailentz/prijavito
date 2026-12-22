import * as Clipboard from 'expo-clipboard';
import * as MailComposer from 'expo-mail-composer';
import { Platform } from 'react-native';
import Share from 'react-native-share';
import type { EmailMessage } from '@prijavi/shared';

export type SendOutcome =
  /** iOS Mail confirmed the send */
  | 'sent'
  /** user cancelled or saved a draft in iOS Mail */
  | 'not_sent'
  /** Android, or the share-sheet fallback: we can't know, so we ask */
  | 'unknown';

/**
 * Opens the user's own mail app with everything filled in.
 * - iOS with Apple Mail set up: in-app compose sheet, result reported back.
 * - Android: the user's mail app (Gmail, Outlook, …); no result available.
 * - No mail app set up: share sheet with photos and text, and the
 *   recipients copied to the clipboard (iOS can't pre-fill them here).
 */
export async function openMail(message: EmailMessage, attachments: string[]): Promise<{ outcome: SendOutcome; usedFallback: boolean }> {
  if (await MailComposer.isAvailableAsync()) {
    const result = await MailComposer.composeAsync({
      recipients: message.to,
      ccRecipients: message.cc,
      subject: message.subject,
      body: message.body,
      attachments,
    });
    if (Platform.OS === 'ios') {
      return { outcome: result.status === MailComposer.MailComposerStatus.SENT ? 'sent' : 'not_sent', usedFallback: false };
    }
    return { outcome: 'unknown', usedFallback: false };
  }

  await Clipboard.setStringAsync([...message.to, ...message.cc].join(', '));
  try {
    await Share.open({
      title: message.subject,
      subject: message.subject,
      message: message.body,
      email: message.to.join(','),
      urls: attachments,
      type: 'image/jpeg',
      failOnCancel: false,
    });
  } catch {
    // user closed the sheet
  }
  return { outcome: 'unknown', usedFallback: true };
}
