// Structural-fix letters (accountability loop, step 5).
// Every street segment with 10 or more sent reports in the last 30 days gets
// a letter to the Sekretarijat za saobraćaj and its municipality.
//   npm run hotspots --workspace ops
import { buildHotspotLetter, getViolation, OPERATOR_THRESHOLDS } from '@prijavi/shared';
import { csv, db, outDir, requireOperator, write } from './lib';

requireOperator();

const { hotspotReports, hotspotDays } = OPERATOR_THRESHOLDS;
const since = new Date(Date.now() - hotspotDays * 86400_000);

const { data, error } = await db()
  .from('reports')
  .select('street_osm_id, street_name, municipality, violation_type')
  .eq('send_status', 'sent')
  .eq('integrity', 'pass')
  .not('street_osm_id', 'is', null)
  .gte('registered_at', since.toISOString());
if (error) throw error;

type Group = { street: string; municipality: string; count: number; types: Map<string, number> };
const groups = new Map<number, Group>();
for (const r of data) {
  const g = groups.get(r.street_osm_id) ?? {
    street: r.street_name ?? 'nepoznata ulica', municipality: r.municipality ?? '', count: 0, types: new Map(),
  };
  g.count++;
  g.types.set(r.violation_type, (g.types.get(r.violation_type) ?? 0) + 1);
  groups.set(r.street_osm_id, g);
}

const hot = [...groups.entries()].filter(([, g]) => g.count >= hotspotReports).sort((a, b) => b[1].count - a[1].count);
const dir = outDir(`hotspots-${new Date().toISOString().slice(0, 10)}`);

for (const [osmId, g] of hot) {
  const top = [...g.types.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([t]) => getViolation(t)?.label.toLowerCase() ?? t);
  const letter = buildHotspotLetter({
    street: g.street, municipality: g.municipality, reportCount: g.count, days: hotspotDays, topViolations: top, date: new Date(),
  });
  write(dir, `${osmId}-${g.street.replace(/[^\p{L}\p{N}]+/gu, '-')}.txt`, `${letter.subject}\n\n${letter.body}\n`);
}
write(dir, 'spisak.csv', csv([['OSM id', 'Ulica', 'Opština', 'Prijava'], ...hot.map(([id, g]) => [id, g.street, g.municipality, g.count])]));

console.log(`${hot.length} street segments at or above ${hotspotReports} reports in ${hotspotDays} days.`);
console.log(`Letters written to ${dir}`);
