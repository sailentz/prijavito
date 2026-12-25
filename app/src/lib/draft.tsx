import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import {
  buildReportEmail,
  canonicalPayload,
  makeReportId,
  type EmailMessage,
  type ViolationId,
} from '@prijavi/shared';
import { registerReport } from './api';
import { settings } from './config';
import { getDeviceKey, randomBytes } from './device';
import { integrityFor } from './integrity';
import { deletePhotos, stampPhoto, type RawPhoto } from './photo';
import { getProfile, saveEditToken, saveReport } from './storage';

/** A report while it is being made. Lives only in memory. */
export interface Draft {
  photos: RawPhoto[];
  violation?: ViolationId;
  address: string;
  municipality: string;
  plate: string;
  note: string;
  prepared?: Prepared;
}

export interface Prepared {
  id: string;
  attachments: string[];
  hashes: string[];
  message: EmailMessage;
  editToken: string;
}

const EMPTY: Draft = { photos: [], address: '', municipality: '', plate: '', note: '' };

interface DraftContextValue {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  reset: () => void;
  prepare: () => Promise<Prepared>;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(EMPTY);

  const update = useCallback((patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch, prepared: patch.prepared ?? (changesContent(patch) ? undefined : d.prepared) }));
  }, []);

  const reset = useCallback(() => {
    setDraft((d) => {
      deletePhotos([...d.photos.map((p) => p.uri), ...(d.prepared?.attachments ?? [])]);
      return EMPTY;
    });
  }, []);

  /**
   * Stamps and fingerprints the photos, proves device integrity and registers
   * the report with the server. Runs once per draft; the result is reused if
   * the user opens the mail app again.
   */
  const prepare = useCallback(async (): Promise<Prepared> => {
    if (draft.prepared) return draft.prepared;
    if (!draft.violation || draft.photos.length === 0) throw new Error('Draft incomplete');
    // Never attach a photo whose faces weren't blurred (see the photo check screen).
    if (draft.photos.some((p) => !p.cleaned)) throw new Error('Photos not checked for faces');
    const cfg = settings();
    const id = makeReportId(randomBytes);
    const first = draft.photos[0];
    const addressLine = draft.municipality ? `${draft.address}, ${draft.municipality}` : draft.address;

    const stamped = [];
    for (let i = 0; i < draft.photos.length; i++) {
      stamped.push(
        await stampPhoto(draft.photos[i], { address: addressLine, id }, {
          longSide: cfg.photoLongSide, quality: cfg.photoQuality, index: i,
        }),
      );
    }
    const hashes = stamped.map((s) => s.hash);
    const deviceKey = await getDeviceKey();
    const deviceTime = new Date(first.takenAt).toISOString();
    const payload = canonicalPayload({
      id, deviceKey, deviceTime, lat: first.lat, lon: first.lon, violation: draft.violation, photoHashes: hashes,
    });
    const integrity = await integrityFor(payload, deviceKey);

    const registered = await registerReport({
      id,
      deviceKey,
      deviceTime,
      lat: first.lat,
      lon: first.lon,
      accuracy: first.accuracy,
      heading: null,
      mocked: false,
      violation: draft.violation,
      photoHashes: hashes,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      integrity,
    });
    await saveEditToken(id, registered.editToken);

    const profile = await getProfile();
    const message = buildReportEmail({
      id,
      violation: draft.violation,
      address: draft.address,
      municipality: draft.municipality,
      lat: first.lat,
      lon: first.lon,
      accuracyMeters: first.accuracy,
      takenAt: new Date(first.takenAt),
      plate: draft.plate,
      note: draft.note,
      photoHashes: hashes,
      signer: { name: profile.name, phone: profile.phone },
      to: cfg.to,
      cc: cfg.cc,
      websiteUrl: cfg.websiteUrl,
    });

    await saveReport({
      id,
      createdAt: new Date().toISOString(),
      violation: draft.violation,
      address: draft.address,
      municipality: draft.municipality,
      status: 'registered',
      followup: 'unanswered',
    });

    const prepared: Prepared = { id, attachments: stamped.map((s) => s.uri), hashes, message, editToken: registered.editToken };
    setDraft((d) => ({ ...d, prepared }));
    return prepared;
  }, [draft]);

  const value = useMemo(() => ({ draft, update, reset, prepare }), [draft, update, reset, prepare]);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

/** Any change to what the email says invalidates an already prepared report. */
function changesContent(patch: Partial<Draft>): boolean {
  return ['photos', 'violation', 'address', 'municipality', 'plate', 'note'].some((k) => k in patch);
}

export function useDraft(): DraftContextValue {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useDraft outside DraftProvider');
  return ctx;
}
