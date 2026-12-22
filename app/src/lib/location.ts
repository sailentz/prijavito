import * as Location from 'expo-location';

export interface Fix {
  lat: number;
  lon: number;
  accuracy: number;
  heading: number | null;
  mocked: boolean;
  at: number;
}

export async function ensureLocationPermission(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  const asked = await Location.requestForegroundPermissionsAsync();
  return asked.granted;
}

/**
 * Best available position, waiting up to `timeoutMs` for the accuracy to
 * reach `targetAccuracy` metres. Returns the best fix seen even if the target
 * isn't reached; the caller decides whether it is good enough.
 */
export async function getFix(targetAccuracy: number, timeoutMs = 15_000): Promise<Fix | null> {
  let best: Fix | null = null;
  const toFix = (l: Location.LocationObject): Fix => ({
    lat: l.coords.latitude,
    lon: l.coords.longitude,
    accuracy: l.coords.accuracy ?? 9999,
    heading: l.coords.heading ?? null,
    mocked: l.mocked === true,
    at: l.timestamp,
  });

  return new Promise<Fix | null>((resolve) => {
    let sub: Location.LocationSubscription | null = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      sub?.remove();
      clearTimeout(timer);
      resolve(best);
    };
    const timer = setTimeout(finish, timeoutMs);
    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Highest, timeInterval: 1000, distanceInterval: 0 },
      (l) => {
        const f = toFix(l);
        if (!best || f.accuracy < best.accuracy) best = f;
        if (f.accuracy <= targetAccuracy) finish();
      },
    )
      .then((s) => {
        sub = s;
        if (done) s.remove();
      })
      .catch(finish);
  });
}
