// Validate upstream prayer time fixtures under Shared/Times as a test trust boundary

// Allowed values mirror the public calculation models
const METHODS = new Set([
  'MuslimWorldLeague',
  'Egyptian',
  'Karachi',
  'UmmAlQura',
  'Dubai',
  'MoonsightingCommittee',
  'NorthAmerica',
  'Kuwait',
  'Qatar',
  'Singapore',
  'Tehran',
  'Turkey',
  'Other',
]);
const MADHABS = new Set(['Shafi', 'Hanafi']);
const HIGH_LATITUDE_RULES = new Set([
  'MiddleOfTheNight',
  'SeventhOfTheNight',
  'TwilightAngle',
]);
const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

interface FixtureParams {
  latitude: unknown;
  longitude: unknown;
  timezone: unknown;
  method: unknown;
  madhab: unknown;
  highLatitudeRule: unknown;
}

interface FixtureEntry {
  date: unknown;
  fajr: unknown;
  sunrise: unknown;
  dhuhr: unknown;
  asr: unknown;
  maghrib: unknown;
  isha: unknown;
}

interface Fixture {
  params?: FixtureParams;
  source?: unknown;
  variance?: unknown;
  times?: FixtureEntry[];
}

const errors: string[] = [];

// Reject unknown time zones rather than relying on host fallback behavior
function isValidZone(zone: unknown): zone is string {
  if (typeof zone !== 'string') {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function checkFile(path: string, raw: string): void {
  if (!/^Shared\/Times\/[^/]+-[^/]+\.json$/.test(path)) {
    errors.push(`${path}: expected City-Country.json naming`);
  }
  let data: Fixture;
  try {
    data = JSON.parse(raw) as Fixture;
  } catch (error) {
    errors.push(`${path}: invalid JSON (${String(error)})`);
    return;
  }
  const params = data.params;
  if (!params) {
    errors.push(`${path}: missing params`);
  } else {
    if (
      typeof params.latitude !== 'number' ||
      !Number.isFinite(params.latitude) ||
      Math.abs(params.latitude) > 90
    ) {
      errors.push(`${path}: invalid latitude`);
    }
    if (
      typeof params.longitude !== 'number' ||
      !Number.isFinite(params.longitude) ||
      Math.abs(params.longitude) > 180
    ) {
      errors.push(`${path}: invalid longitude`);
    }
    if (!isValidZone(params.timezone)) {
      errors.push(`${path}: invalid timezone`);
    }
    if (typeof params.method !== 'string' || !METHODS.has(params.method)) {
      errors.push(`${path}: unknown calculation method`);
    }
    if (typeof params.madhab !== 'string' || !MADHABS.has(params.madhab)) {
      errors.push(`${path}: unknown madhab`);
    }
    if (
      typeof params.highLatitudeRule !== 'string' ||
      !HIGH_LATITUDE_RULES.has(params.highLatitudeRule)
    ) {
      errors.push(`${path}: unknown highLatitudeRule`);
    }
  }
  const sourceOk =
    (typeof data.source === 'string' && data.source.length > 0) ||
    (Array.isArray(data.source) &&
      data.source.length > 0 &&
      data.source.every((item) => typeof item === 'string'));
  if (!sourceOk) {
    errors.push(`${path}: missing source attribution`);
  }
  if (
    data.variance !== undefined &&
    (typeof data.variance !== 'number' ||
      !Number.isFinite(data.variance) ||
      data.variance < 0)
  ) {
    errors.push(`${path}: invalid variance`);
  }
  if (!Array.isArray(data.times) || data.times.length === 0) {
    errors.push(`${path}: missing times`);
    return;
  }
  for (const [index, entry] of data.times.entries()) {
    if (
      typeof entry.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)
    ) {
      errors.push(`${path}: times[${String(index)}] invalid date`);
    }
    for (const prayer of PRAYERS) {
      if (
        typeof entry[prayer] !== 'string' ||
        !/^\d{1,2}:\d{2} [AP]M$/.test(entry[prayer])
      ) {
        errors.push(`${path}: times[${String(index)}] invalid ${prayer}`);
      }
    }
  }
}

// Validate only tracked upstream fixtures
const files = Bun.spawnSync([
  'git',
  'ls-files',
  'Shared/Times/*.json',
]).stdout.toString();
for (const path of files.split(/\r?\n/).filter(Boolean)) {
  checkFile(path, await Bun.file(path).text());
}

// Report all fixture defects in one pass
if (errors.length > 0) {
  console.error(`✗ Fixture integrity (${String(errors.length)} issues)`);
  for (const error of errors.slice(0, 30)) {
    console.error(`  ${error}`);
  }
  process.exit(1);
}
console.log(
  `✓ Fixture integrity (${String(files.split(/\r?\n/).filter(Boolean).length)} files)`,
);
