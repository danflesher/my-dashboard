// One-off generator for the fake FastForward Logistics dataset.
// Run with `node scripts/generate-data.mjs` to regenerate src/data/*.json.
// Uses a seeded PRNG so output is reproducible across runs.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '../src/data');

// Mulberry32 seeded PRNG for reproducible "random" data.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260101);
const randRange = (min, max) => min + rand() * (max - min);
const randInt = (min, max) => Math.round(randRange(min, max));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const round = (n, d = 0) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

const MONTH_NUMS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const REGIONS = ['West', 'Midwest', 'South', 'Northeast'];
const MODES = ['Truckload', 'LTL', 'Intermodal', 'Air'];

// Relative size of each region's shipment volume (South/Midwest are largest).
// Normalized to sum to 1 so BASE_MONTHLY_SHIPMENTS represents the whole business,
// matching targets.json's "monthly target for the whole business".
const REGION_WEIGHT_RAW = { West: 1.0, Midwest: 1.25, South: 1.3, Northeast: 0.85 };
const REGION_WEIGHT_SUM = Object.values(REGION_WEIGHT_RAW).reduce((a, b) => a + b, 0);
const REGION_WEIGHT = Object.fromEntries(
  Object.entries(REGION_WEIGHT_RAW).map(([region, w]) => [region, w / REGION_WEIGHT_SUM])
);
// Share of shipments carried by each mode (sums to 1).
const MODE_WEIGHT = { Truckload: 0.45, LTL: 0.3, Intermodal: 0.18, Air: 0.07 };
// Seasonal multiplier per month: peak in Oct/Nov, smaller spring bump.
const SEASON = {
  '2026-01': 0.9, '2026-02': 0.88, '2026-03': 1.04, '2026-04': 1.08,
  '2026-05': 1.0, '2026-06': 0.97, '2026-07': 0.95, '2026-08': 0.97,
  '2026-09': 1.02, '2026-10': 1.18, '2026-11': 1.24, '2026-12': 1.02,
};
const WINTER_MONTHS = new Set(['2026-01', '2026-02', '2026-12']);

// Baseline on-time rate per mode; mode-weighted blend centers near the 0.92
// target in non-winter months so the KPI card shows real above/below variety
// (not "below target" every single month). Air is set comfortably above the
// target all year.
const MODE_ON_TIME = { Air: 0.965, Truckload: 0.94, LTL: 0.905, Intermodal: 0.88 };
// Baseline average transit days per mode.
const MODE_TRANSIT = { Air: 2, Truckload: 4, LTL: 5, Intermodal: 7 };

const BASE_MONTHLY_SHIPMENTS = 9000;
// 2025 ran 4-8% lower in volume than 2026, with the same seasonal shape.
// A single scale (plus light per-row noise) keeps the yearly aggregate
// reliably inside that band rather than drifting from averaged-out noise.
const YEAR_2025_VOLUME_SCALE = randRange(0.92, 0.96);
const YEAR_2025_ON_TIME_OFFSET = -0.015;

/**
 * Generates one year's month x region x mode rows. `volumeScale` and
 * `onTimeOffset` let 2025 sit slightly below 2026 while sharing the same
 * seasonal/regional/mode shape and winter "stories".
 */
function generateYearRows(year, volumeScale, onTimeOffset) {
  const rows = [];
  for (const monthNum of MONTH_NUMS) {
    const month = `${year}-${monthNum}`;
    const seasonKey = `2026-${monthNum}`;
    const isWinter = WINTER_MONTHS.has(seasonKey);
    for (const region of REGIONS) {
      for (const mode of MODES) {
        const base =
          BASE_MONTHLY_SHIPMENTS *
          REGION_WEIGHT[region] *
          MODE_WEIGHT[mode] *
          SEASON[seasonKey] *
          volumeScale;
        const shipments = Math.max(1, Math.round(base * randRange(0.94, 1.06)));

        let onTimeRate = MODE_ON_TIME[mode] + onTimeOffset;
        // General winter dip (88-96% overall band is preserved).
        if (isWinter) onTimeRate -= 0.025;
        // Northeast underperforms specifically in winter months.
        if (region === 'Northeast' && isWinter) onTimeRate -= 0.09;
        onTimeRate += randRange(-0.015, 0.015);
        onTimeRate = Math.min(0.985, Math.max(0.74, onTimeRate));

        let avgTransitDays = MODE_TRANSIT[mode];
        if (isWinter) avgTransitDays += 0.4;
        if (region === 'Northeast' && isWinter) avgTransitDays += 0.8;
        avgTransitDays += randRange(-0.3, 0.3);

        rows.push({
          year,
          month,
          region,
          mode,
          shipments,
          onTimeShipments: Math.round(shipments * onTimeRate),
          avgTransitDays: round(Math.max(1, avgTransitDays), 1),
        });
      }
    }
  }
  return rows;
}

const metrics = [
  ...generateYearRows(2025, YEAR_2025_VOLUME_SCALE, YEAR_2025_ON_TIME_OFFSET),
  ...generateYearRows(2026, 1, 0),
];

const targets = {
  onTimeRate: 0.92,
  avgTransitDays: 4.5,
  avgTransitDaysByMode: { ...MODE_TRANSIT },
  maxAgedExceptions: 10,
};

// --- Exceptions ---
const EXCEPTION_TYPES = [
  { type: 'Carrier Delay', weight: 0.3 },
  { type: 'Weather', weight: 0.2 },
  { type: 'Damage', weight: 0.15 },
  { type: 'Address Issue', weight: 0.15 },
  { type: 'Documentation', weight: 0.12 },
  { type: 'Customs Hold', weight: 0.08 },
];
const SEVERITIES = [
  { value: 'High', weight: 0.25 },
  { value: 'Medium', weight: 0.5 },
  { value: 'Low', weight: 0.25 },
];
const STATUSES = [
  { value: 'Open', weight: 0.45 },
  { value: 'In Progress', weight: 0.4 },
  { value: 'Escalated', weight: 0.15 },
];
const FIRST_NAMES = [
  'Dana', 'Marcus', 'Priya', 'Evan', 'Sofia', 'Jalen', 'Renee', 'Omar',
  'Kayla', 'Trent', 'Mei', 'Luis', 'Harper', 'Ibrahim', 'Nadia', 'Colin',
];
const LAST_INITIALS = ['R', 'B', 'K', 'T', 'M', 'S', 'D', 'V', 'L', 'P'];
const COMPANY_PREFIXES = [
  'Summit', 'Cascade', 'Harbor', 'Granite', 'Prairie', 'Vanguard', 'Meridian',
  'Union', 'Atlas', 'Crestwood', 'Riverbend', 'Longview', 'Ironwood', 'Cobalt',
];
const COMPANY_SUFFIXES = [
  'Freight Co.', 'Supply Chain', 'Industries', 'Manufacturing', 'Trading Co.',
  'Logistics Group', 'Distribution', 'Holdings',
];

function weightedPick(items) {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.type ?? item.value;
  }
  return items[items.length - 1].type ?? items[items.length - 1].value;
}

const TODAY = new Date('2026-12-15T00:00:00Z');
const YEAR_START = new Date('2026-01-01T00:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const daysBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / DAY_MS);

// Age buckets give a believable spread: some very fresh, a solid middle
// band of 7+ day cases that need attention, and only a few left to linger
// past a month.
const MAX_DAYS_BACK = daysBetween(YEAR_START, TODAY);
const AGE_BUCKETS = [
  { min: 0, max: 2, weight: 0.22 },
  { min: 3, max: 6, weight: 0.32 },
  { min: 7, max: 29, weight: 0.38 },
  { min: 30, max: Math.min(90, MAX_DAYS_BACK), weight: 0.08 },
];

function pickAgeBucket() {
  const total = AGE_BUCKETS.reduce((sum, b) => sum + b.weight, 0);
  let r = rand() * total;
  for (const bucket of AGE_BUCKETS) {
    r -= bucket.weight;
    if (r <= 0) return bucket;
  }
  return AGE_BUCKETS[AGE_BUCKETS.length - 1];
}

function randomOpenedDate() {
  const bucket = pickAgeBucket();
  const daysAgo = randInt(bucket.min, bucket.max);
  const date = new Date(TODAY.getTime() - daysAgo * DAY_MS);
  return date;
}

const EXCEPTION_COUNT = randInt(50, 70);
const exceptions = [];
for (let i = 0; i < EXCEPTION_COUNT; i++) {
  const openedDate = randomOpenedDate();
  const ageDays = daysBetween(openedDate, TODAY);
  const region = pick(REGIONS);
  const mode = pick(MODES);
  exceptions.push({
    id: `EX-${1000 + i}`,
    shipmentId: `SH-${randInt(10000, 99999)}`,
    type: weightedPick(EXCEPTION_TYPES),
    severity: weightedPick(SEVERITIES),
    status: weightedPick(STATUSES),
    region,
    mode,
    openedDate: openedDate.toISOString().slice(0, 10),
    ageDays,
    owner: `${pick(FIRST_NAMES)} ${pick(LAST_INITIALS)}.`,
    customer: `${pick(COMPANY_PREFIXES)} ${pick(COMPANY_SUFFIXES)}`,
  });
}

writeFileSync(resolve(dataDir, 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
writeFileSync(resolve(dataDir, 'targets.json'), JSON.stringify(targets, null, 2) + '\n');
writeFileSync(resolve(dataDir, 'exceptions.json'), JSON.stringify(exceptions, null, 2) + '\n');

console.log(`Wrote ${metrics.length} metric rows, targets.json, and ${exceptions.length} exception records.`);
