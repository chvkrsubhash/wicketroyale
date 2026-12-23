import fs from 'node:fs/promises';
import path from 'node:path';
import type { ParsedFormatStats, VerifiedRealPlayerRecord } from './fetch-real-players.js';

/**
 * Applies database/imports/player-corrections.json to the imported players.
 * fetch-real-players.ts runs this after every import, so fixes are never lost.
 * Run directly to re-apply it: npx tsx scripts/player-corrections.ts
 */

type Format = 'TEST' | 'ODI' | 'T20I';

interface Corrections {
  stillPlaying: string[];
  debut2010: string[];
  players: Record<
    string,
    {
      countryCode?: string;
      careerStartYear?: number;
      careerEndYear?: number;
      /** The "T20" figures are from domestic cricket, so there is no T20I card. */
      domesticT20Only?: boolean;
      stats?: Partial<Record<Format, Partial<ParsedFormatStats>>>;
    }
  >;
}

const COUNTRY_NAMES: Record<string, string> = {
  AFG: 'Afghanistan', AUS: 'Australia', BAN: 'Bangladesh', CAN: 'Canada', DEN: 'Denmark',
  EAF: 'East Africa', ENG: 'England', ESP: 'Spain', IND: 'India', IRE: 'Ireland', KEN: 'Kenya',
  NAM: 'Namibia', NED: 'Netherlands', NEP: 'Nepal', NZ: 'New Zealand', OMA: 'Oman', PAK: 'Pakistan',
  RSA: 'South Africa', SCO: 'Scotland', SL: 'Sri Lanka', UAE: 'United Arab Emirates',
  USA: 'United States', VAN: 'Vanuatu', WI: 'West Indies', ZIM: 'Zimbabwe',
};

const MIN_BALLS_FOR_ECONOMY = 120;

/** Runs conceded per over. Wikipedia gives average, wickets and balls, which is enough to work it out. */
function economy(s: ParsedFormatStats): number | null {
  if (!s.bowlingAverage || !s.wickets || !s.ballsBowled || s.ballsBowled < MIN_BALLS_FOR_ECONOMY) return null;
  return Math.round(((s.bowlingAverage * s.wickets * 6) / s.ballsBowled) * 100) / 100;
}

const FILE = 'database/imports/player-corrections.json';

export async function applyCorrections(
  records: VerifiedRealPlayerRecord[]
): Promise<VerifiedRealPlayerRecord[]> {
  const { stillPlaying, debut2010, players } = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), FILE), 'utf-8')
  ) as Corrections;

  return records.map((record) => {
    const title = record.wikipediaTitle;
    const fix = players[title] ?? {};
    const countryCode = fix.countryCode ?? record.countryCode;
    const active = stillPlaying.includes(title);
    // Older imports wrote 2010 whenever the debut year was missing.
    const importedStart =
      record.careerStartYear === 2010 && !debut2010.includes(title) ? null : record.careerStartYear;

    const formats: VerifiedRealPlayerRecord['formats'] = {};
    for (const format of ['TEST', 'ODI', 'T20I'] as const) {
      const imported = record.formats[format];
      if (!imported || (format === 'T20I' && fix.domesticT20Only)) continue;
      const stats = { ...imported, ...fix.stats?.[format] };
      formats[format] = { ...stats, bowlingEconomy: economy(stats) };
    }

    return {
      ...record,
      country: COUNTRY_NAMES[countryCode] ?? record.country,
      countryCode,
      careerStartYear: fix.careerStartYear ?? importedStart,
      careerEndYear: active ? null : fix.careerEndYear ?? record.careerEndYear,
      active,
      formats,
    };
  });
}

async function main() {
  const file = path.resolve(process.cwd(), 'database/imports/real-players-verified.json');
  const records = JSON.parse(await fs.readFile(file, 'utf-8')) as VerifiedRealPlayerRecord[];
  await fs.writeFile(file, JSON.stringify(await applyCorrections(records), null, 2), 'utf-8');
  console.log(`Applied corrections to ${records.length} players.`);
}

if (process.argv[1]?.endsWith('player-corrections.ts')) void main();
