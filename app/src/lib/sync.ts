import { sendFollowup, setReportStatus, type FollowupAnswer } from './api';
import { settings } from './config';
import { scheduleFollowup } from './notifications';
import { getEditToken, listReports, updateReport } from './storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Status and follow-up answers are saved on the phone first, then sent to the
 * server. Anything that failed (no network) is retried the next time the
 * home screen opens.
 */
const PENDING = 'pending-sync.v1';

type Pending = { id: string; kind: 'status' | 'followup'; value: string };

async function readPending(): Promise<Pending[]> {
  const raw = await AsyncStorage.getItem(PENDING);
  return raw ? (JSON.parse(raw) as Pending[]) : [];
}

async function writePending(items: Pending[]): Promise<void> {
  await AsyncStorage.setItem(PENDING, JSON.stringify(items));
}

async function push(item: Pending): Promise<boolean> {
  const token = await getEditToken(item.id);
  if (!token) return true; // nothing we can do; drop it
  try {
    if (item.kind === 'status') await setReportStatus(item.id, token, item.value as 'sent' | 'cancelled');
    else await sendFollowup(item.id, token, item.value as FollowupAnswer);
    return true;
  } catch {
    return false;
  }
}

async function enqueue(item: Pending): Promise<void> {
  if (await push(item)) return;
  const list = (await readPending()).filter((p) => !(p.id === item.id && p.kind === item.kind));
  list.push(item);
  await writePending(list);
}

export async function retryPending(): Promise<void> {
  const left: Pending[] = [];
  for (const item of await readPending()) if (!(await push(item))) left.push(item);
  await writePending(left);
}

export async function markSent(id: string): Promise<void> {
  const sentAt = new Date().toISOString();
  const notificationId = await scheduleFollowup(id, settings().followupHours);
  await updateReport(id, { status: 'sent', sentAt, notificationId });
  await enqueue({ id, kind: 'status', value: 'sent' });
}

export async function markCancelled(id: string): Promise<void> {
  await updateReport(id, { status: 'cancelled' });
  await enqueue({ id, kind: 'status', value: 'cancelled' });
}

export async function answerFollowup(id: string, answer: FollowupAnswer): Promise<void> {
  await updateReport(id, { followup: answer });
  await enqueue({ id, kind: 'followup', value: answer });
}

/** Reports still waiting for their 72-hour answer whose time has come. */
export async function dueFollowups(): Promise<string[]> {
  const hours = settings().followupHours;
  const now = Date.now();
  return (await listReports())
    .filter((r) => r.status === 'sent' && r.followup === 'unanswered' && r.sentAt)
    .filter((r) => now - Date.parse(r.sentAt!) >= hours * 3600_000)
    .map((r) => r.id);
}
