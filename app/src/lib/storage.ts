import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { ViolationId } from '@prijavi/shared';

/** A report as remembered on this phone (never uploaded as a whole). */
export interface LocalReport {
  id: string;
  createdAt: string;
  sentAt?: string;
  violation: ViolationId;
  address: string;
  municipality: string;
  status: 'registered' | 'sent' | 'cancelled';
  followup: 'unanswered' | 'replied' | 'officer_came' | 'no_reply';
  notificationId?: string;
}

export interface Profile {
  name: string;
  phone: string;
  consented: boolean;
  onboarded: boolean;
}

const REPORTS = 'reports.v1';
const PROFILE = 'profile.v1';
const tokenKey = (id: string) => `edit-token-${id.replace('-', '_')}`;

export async function listReports(): Promise<LocalReport[]> {
  const raw = await AsyncStorage.getItem(REPORTS);
  const list = raw ? (JSON.parse(raw) as LocalReport[]) : [];
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getReport(id: string): Promise<LocalReport | undefined> {
  return (await listReports()).find((r) => r.id === id);
}

export async function saveReport(report: LocalReport): Promise<void> {
  const list = (await listReports()).filter((r) => r.id !== report.id);
  list.push(report);
  await AsyncStorage.setItem(REPORTS, JSON.stringify(list));
}

export async function updateReport(id: string, patch: Partial<LocalReport>): Promise<LocalReport | undefined> {
  const r = await getReport(id);
  if (!r) return undefined;
  const next = { ...r, ...patch };
  await saveReport(next);
  return next;
}

/** The per-report secret that lets this phone update status and follow-up. */
export async function saveEditToken(id: string, token: string): Promise<void> {
  await SecureStore.setItemAsync(tokenKey(id), token);
}

export async function getEditToken(id: string): Promise<string | null> {
  return SecureStore.getItemAsync(tokenKey(id));
}

export async function getProfile(): Promise<Profile> {
  const raw = await AsyncStorage.getItem(PROFILE);
  return raw ? (JSON.parse(raw) as Profile) : { name: '', phone: '', consented: false, onboarded: false };
}

export async function saveProfile(patch: Partial<Profile>): Promise<Profile> {
  const next = { ...(await getProfile()), ...patch };
  await AsyncStorage.setItem(PROFILE, JSON.stringify(next));
  return next;
}

/** Removes everything this app stored on the phone. */
export async function wipeLocal(): Promise<void> {
  for (const r of await listReports()) await SecureStore.deleteItemAsync(tokenKey(r.id));
  await AsyncStorage.multiRemove([REPORTS, PROFILE]);
}
