import fs from 'node:fs/promises';
import path from 'node:path';
import { applyCorrections } from './player-corrections.js';

export interface ParsedFormatStats {
  matches: number | null;
  innings: number | null;
  notOuts: number | null;
  runs: number | null;
  highestScore: number | null;
  highestScoreNotOut: boolean;
  battingAverage: number | null;
  ballsFaced: number | null;
  battingStrikeRate: number | null;
  centuries: number | null;
  halfCenturies: number | null;
  fours: number | null;
  sixes: number | null;
  bowlingInnings: number | null;
  ballsBowled: number | null;
  runsConceded: number | null;
  wickets: number | null;
  bestBowling: string | null;
  bowlingAverage: number | null;
  bowlingEconomy: number | null;
  bowlingStrikeRate: number | null;
  fourWicketHauls: number | null;
  fiveWicketHauls: number | null;
  tenWicketHauls: number | null;
  catches: number | null;
  stumpings: number | null;
  runOuts: number | null;
}

export interface VerifiedRealPlayerRecord {
  externalSource: 'wikipedia';
  externalPlayerId: string;
  wikipediaTitle: string;
  fullName: string;
  displayName: string;
  country: string;
  countryCode: string;
  competitionCategory: 'MENS' | 'WOMENS';
  role: 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';
  battingStyle: string;
  bowlingStyle: string | null;
  dateOfBirth: string | null;
  /** Null when it could not be confirmed. */
  careerStartYear: number | null;
  careerEndYear: number | null;
  active: boolean;
  imageUrl: string;
  imageSource: string;
  imageLicense: string;
  imageAttribution: string;
  statsSource: string;
  statsSourceUrl: string;
  statsSnapshotDate: string;
  formats: {
    TEST?: ParsedFormatStats;
    ODI?: ParsedFormatStats;
    T20I?: ParsedFormatStats;
  };
}

const COUNTRY_MAP: { match: RegExp; country: string; code: string }[] = [
  { match: /\bIndia\b/i, country: 'India', code: 'IND' },
  { match: /\bAustralia\b/i, country: 'Australia', code: 'AUS' },
  { match: /\bEngland\b/i, country: 'England', code: 'ENG' },
  { match: /\bNew Zealand\b/i, country: 'New Zealand', code: 'NZ' },
  { match: /\bSouth Africa\b/i, country: 'South Africa', code: 'RSA' },
  { match: /\bPakistan\b/i, country: 'Pakistan', code: 'PAK' },
  { match: /\bSri Lanka\b/i, country: 'Sri Lanka', code: 'SL' },
  { match: /\bBangladesh\b/i, country: 'Bangladesh', code: 'BAN' },
  { match: /\bAfghanistan\b/i, country: 'Afghanistan', code: 'AFG' },
  { match: /\bWest Indies\b/i, country: 'West Indies', code: 'WI' },
  { match: /\bZimbabwe\b/i, country: 'Zimbabwe', code: 'ZIM' },
  { match: /\bIreland\b/i, country: 'Ireland', code: 'IRE' },
  { match: /\bNetherlands\b/i, country: 'Netherlands', code: 'NED' },
  { match: /\bScotland\b/i, country: 'Scotland', code: 'SCO' },
  { match: /\bNepal\b/i, country: 'Nepal', code: 'NEP' },
  { match: /\bUnited Arab Emirates\b|\bUAE\b/i, country: 'United Arab Emirates', code: 'UAE' },
  { match: /\bUnited States\b|\bUSA\b/i, country: 'United States', code: 'USA' },
  { match: /\bCanada\b/i, country: 'Canada', code: 'CAN' },
  { match: /\bNamibia\b/i, country: 'Namibia', code: 'NAM' },
  { match: /\bOman\b/i, country: 'Oman', code: 'OMA' },
];

// All named players from Section 4 + associate nation internationals
const CORE_PLAYERS: { title: string; category: 'MENS' | 'WOMENS' }[] = [
  // India
  'Sachin Tendulkar', 'Virat Kohli', 'Rohit Sharma', 'MS Dhoni', 'Rahul Dravid',
  'Sourav Ganguly', 'Virender Sehwag', 'Yuvraj Singh', 'Kapil Dev', 'Sunil Gavaskar',
  'Anil Kumble', 'Harbhajan Singh', 'Zaheer Khan', 'Jasprit Bumrah', 'Mohammed Shami',
  'Ravindra Jadeja', 'Ravichandran Ashwin', 'Hardik Pandya', 'Shubman Gill', 'Rishabh Pant',
  'KL Rahul', 'Suryakumar Yadav', 'Kuldeep Yadav', 'Yashasvi Jaiswal',
  // Australia
  'Ricky Ponting', 'Adam Gilchrist', 'Shane Warne', 'Glenn McGrath', 'Brett Lee',
  'Steve Smith (cricketer)', 'David Warner (cricketer)', 'Mitchell Starc', 'Pat Cummins',
  'Glenn Maxwell', 'Travis Head', 'Mitchell Marsh', 'Michael Clarke (cricketer)',
  'Matthew Hayden', 'Shane Watson', 'Don Bradman',
  // England
  'Joe Root', 'Ben Stokes', 'Jos Buttler', 'James Anderson (cricketer)', 'Stuart Broad',
  'Jofra Archer', 'Jonny Bairstow', 'Alastair Cook', 'Kevin Pietersen', 'Andrew Flintoff',
  'Eoin Morgan', 'Harry Brook',
  // South Africa
  'AB de Villiers', 'Jacques Kallis', 'Hashim Amla', 'Dale Steyn', 'Faf du Plessis',
  'Kagiso Rabada', 'Quinton de Kock', 'David Miller (South African cricketer)',
  'Graeme Smith', 'Shaun Pollock', 'Aiden Markram', 'Heinrich Klaasen',
  // New Zealand
  'Kane Williamson', 'Brendon McCullum', 'Trent Boult', 'Tim Southee', 'Ross Taylor',
  'Martin Guptill', 'Daniel Vettori', 'Glenn Phillips (cricketer)', 'Mitchell Santner',
  'Devon Conway', 'Richard Hadlee',
  // Pakistan
  'Babar Azam', 'Mohammad Rizwan', 'Shaheen Afridi', 'Wasim Akram', 'Waqar Younis',
  'Shoaib Akhtar', 'Shahid Afridi', 'Inzamam-ul-Haq', 'Imran Khan', 'Saqlain Mushtaq',
  'Younis Khan', 'Mohammad Amir',
  // Sri Lanka
  'Kumar Sangakkara', 'Mahela Jayawardene', 'Muttiah Muralitharan', 'Lasith Malinga',
  'Sanath Jayasuriya', 'Tillakaratne Dilshan', 'Angelo Mathews', 'Wanindu Hasaranga',
  'Chaminda Vaas', 'Aravinda de Silva',
  // West Indies
  'Chris Gayle', 'Brian Lara', 'Viv Richards', 'Garfield Sobers', 'Kieron Pollard',
  'Andre Russell', 'Dwayne Bravo', 'Sunil Narine', 'Nicholas Pooran', 'Courtney Walsh',
  'Curtly Ambrose', 'Malcolm Marshall',
  // Bangladesh
  'Shakib Al Hasan', 'Tamim Iqbal', 'Mushfiqur Rahim', 'Mustafizur Rahman',
  'Mahmudullah', 'Mashrafe Mortaza', 'Litton Das',
  // Afghanistan
  'Rashid Khan', 'Mohammad Nabi', 'Mujeeb Ur Rahman', 'Rahmanullah Gurbaz',
  'Fazalhaq Farooqi', 'Ibrahim Zadran',
  // Associate & Full Member Extras (ZIM, IRE, NED, SCO, NEP, UAE, USA, CAN, NAM, OMA)
  'Sikandar Raza', 'Andy Flower', 'Heath Streak', 'Sean Williams (cricketer)', 'Blessing Muzarabani',
  'Paul Stirling', 'Andrew Balbirnie', 'Kevin O\'Brien (cricketer)', 'Josh Little', 'Mark Adair',
  'Scott Edwards (cricketer)', 'Bas de Leede', 'Ryan ten Doeschate', 'Max O\'Dowd', 'Logan van Beek',
  'Richie Berrington', 'Kyle Coetzer', 'Calum MacLeod (cricketer)', 'Mark Watt', 'Brandon McMullen',
  'Sandeep Lamichhane', 'Rohit Paudel', 'Dipendra Singh Airee', 'Kushal Bhurtel', 'Paras Khadka',
  'Muhammad Waseem (cricketer, born 1994)', 'Rohan Mustafa', 'Chirag Suri', 'Junaid Siddique',
  'Monank Patel', 'Saurabh Netravalkar', 'Aaron Jones (cricketer)', 'Steven Taylor (American cricketer)',
  'Saad Bin Zafar', 'Navneet Dhaliwal', 'Nicholas Kirton', 'John Davison (cricketer)',
  'Gerhard Erasmus', 'JJ Smit (cricketer)', 'David Wiese', 'Ruben Trumpelmann',
  'Zeeshan Maqsood', 'Jatinder Singh', 'Bilal Khan (Omani cricketer)', 'Aqib Ilyas',
].map((t) => ({ title: t, category: 'MENS' as const }));

const CORE_WOMENS: { title: string; category: 'WOMENS' }[] = [
  'Mithali Raj', 'Jhulan Goswami', 'Harmanpreet Kaur', 'Smriti Mandhana',
  'Shafali Verma', 'Deepti Sharma', 'Ellyse Perry', 'Meg Lanning',
  'Alyssa Healy', 'Beth Mooney', 'Sophie Devine', 'Suzie Bates',
  'Heather Knight (cricketer)', 'Nat Sciver-Brunt', 'Laura Wolvaardt',
  'Marizanne Kapp', 'Chamari Athapaththu', 'Stafanie Taylor',
  'Sarah Taylor (cricketer)', 'Charlotte Edwards', 'Katherine Sciver-Brunt',
  'Megan Schutt', 'Ashleigh Gardner', 'Amelia Kerr', 'Shabnim Ismail',
  'Hayley Matthews', 'Nida Dar', 'Bismah Maroof', 'Salma Khatun',
].map((t) => ({ title: t, category: 'WOMENS' as const }));

const HEADERS = {
  'User-Agent': 'WicketRoyaleDataImporter/1.0 (https://wicketroyale.local; contact@wicketroyale.local)',
};

function stripWikiMarkup(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    // Footnotes, otherwise "133<sup>1</sup>" is read as 1331.
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<(ref|sup)\b[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntOrNull(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = stripWikiMarkup(raw).replace(/,/g, '').replace(/[^0-9-]/g, '');
  if (!cleaned) return null;
  const n = Number.parseInt(cleaned, 10);
  return Number.isFinite(n) ? n : null;
}

function parseFloatOrNull(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = stripWikiMarkup(raw).replace(/,/g, '').replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseTopScore(raw?: string): { score: number | null; notOut: boolean } {
  if (!raw) return { score: null, notOut: false };
  const cleaned = stripWikiMarkup(raw).replace(/,/g, '');
  const notOut = cleaned.includes('*');
  const m = cleaned.match(/\d+/);
  return { score: m ? Number.parseInt(m[0], 10) : null, notOut };
}

function parsePair(raw?: string): [number | null, number | null] {
  if (!raw) return [null, null];
  const cleaned = stripWikiMarkup(raw).replace(/,/g, '');
  const parts = cleaned.split('/');
  if (parts.length < 2) return [null, null];
  const a = Number.parseInt(parts[0].replace(/[^0-9]/g, ''), 10);
  const b = Number.parseInt(parts[1].replace(/[^0-9]/g, ''), 10);
  return [Number.isFinite(a) ? a : null, Number.isFinite(b) ? b : null];
}

function parseInfoboxFields(wikitext: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const lines = wikitext.split('\n');
  for (const line of lines) {
    const m = line.match(/^\s*\|\s*([a-zA-Z0-9_ ]+?)\s*=\s*(.*)$/);
    if (m) {
      const key = m[1].trim().toLowerCase().replace(/\s+/g, '_');
      fields[key] = m[2].trim();
    }
  }
  return fields;
}

function detectFormat(colRaw?: string): 'TEST' | 'ODI' | 'T20I' | null {
  if (!colRaw) return null;
  const s = stripWikiMarkup(colRaw).toUpperCase();
  // A plain "T20" column is domestic cricket, not internationals.
  if (s.includes('T20I')) return 'T20I';
  if (s.includes('WODI') || s.includes('ODI')) return 'ODI';
  if (s.includes('WTEST') || s === 'TEST' || s.includes('TEST')) return 'TEST';
  return null;
}

function detectRole(
  fields: Record<string, string>
): 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER' {
  const roleStr = stripWikiMarkup(fields.role || '').toLowerCase();
  if (roleStr.includes('wicket')) return 'WICKETKEEPER';
  if (roleStr.includes('all-rounder') || roleStr.includes('allrounder')) return 'ALL_ROUNDER';
  if (roleStr.includes('bowler')) return 'BOWLER';
  if (roleStr.includes('bat')) return 'BATSMAN';
  return fields.bowling && !fields.bowling.toLowerCase().includes('n/a') ? 'ALL_ROUNDER' : 'BATSMAN';
}

function detectCountry(fields: Record<string, string>, wikitext: string): { country: string; code: string } {
  // The infobox team comes first. The article text also names opponents and birthplaces, so it is
  // only a fallback, using whichever country is mentioned first.
  for (const source of [fields.country, fields.country1, fields.nationalteam1, wikitext.slice(0, 800)]) {
    const text = stripWikiMarkup(source || '');
    const found = COUNTRY_MAP.map((c) => ({ ...c, at: text.search(c.match) }))
      .filter((c) => c.at >= 0)
      .sort((x, y) => x.at - y.at)[0];
    if (found) return { country: found.country, code: found.code };
  }
  return { country: 'International', code: 'INT' };
}

async function fetchAdditionalWikidataTitles(limit = 380): Promise<{ title: string; category: 'MENS' | 'WOMENS' }[]> {
  const sparql = `
    SELECT DISTINCT ?articleTitle ?genderLabel WHERE {
      ?player wdt:P31 wd:Q5;
              wdt:P106 wd:Q12299841;
              wdt:P2697 ?cricinfoId.
      OPTIONAL { ?player wdt:P21 ?gender. }
      ?article schema:about ?player;
               schema:isPartOf <https://en.wikipedia.org/>;
               schema:name ?articleTitle.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    LIMIT ${limit}
  `;
  try {
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      results: { bindings: { articleTitle: { value: string }; genderLabel?: { value: string } }[] };
    };
    return json.results.bindings.map((b) => ({
      title: b.articleTitle.value,
      category: b.genderLabel?.value?.toLowerCase().includes('female') ? 'WOMENS' : 'MENS',
    }));
  } catch {
    return [];
  }
}

async function fetchBatchFromWikipedia(
  batch: { title: string; category: 'MENS' | 'WOMENS' }[]
): Promise<VerifiedRealPlayerRecord[]> {
  const titlesParam = batch.map((b) => b.title).join('|');
  const categoryByTitle = new Map(batch.map((b) => [b.title.toLowerCase(), b.category]));

  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    titlesParam
  )}&prop=revisions|pageimages&rvprop=content&rvsection=0&pithumbsize=400&redirects=1&format=json`;

  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid?: number;
          title: string;
          thumbnail?: { source: string };
          pageimage?: string;
          revisions?: { '*': string }[];
        }
      >;
    };
  };

  const pages = Object.values(data.query?.pages ?? {});
  const results: VerifiedRealPlayerRecord[] = [];
  const nowIso = new Date().toISOString();

  for (const p of pages) {
    if (!p.pageid || !p.revisions?.[0]?.['*']) continue;
    const wikitext = p.revisions[0]['*'];
    if (!wikitext.includes('Infobox cricketer')) continue;

    const fields = parseInfoboxFields(wikitext);
    const { country, code } = detectCountry(fields, wikitext);
    if (code === 'INT') continue;

    const formats: VerifiedRealPlayerRecord['formats'] = {};
    for (let col = 1; col <= 4; col++) {
      const fmt = detectFormat(fields[`column${col}`]);
      if (!fmt || formats[fmt]) continue;

      const matches = parseIntOrNull(fields[`matches${col}`]);
      const runs = parseIntOrNull(fields[`runs${col}`]);
      const wickets = parseIntOrNull(fields[`wickets${col}`]);
      if (matches === null || matches <= 0) continue;

      const top = parseTopScore(fields[`top_score${col}`]);
      const [c100, c50] = parsePair(fields[`100s/50s${col}`] || fields[`100s_50s${col}`]);
      const [catches, stumpings] = parsePair(
        fields[`catches/stumpings${col}`] || fields[`catches_stumpings${col}`]
      );

      formats[fmt] = {
        matches,
        innings: null,
        notOuts: null,
        runs,
        highestScore: top.score,
        highestScoreNotOut: top.notOut,
        battingAverage: parseFloatOrNull(fields[`bat_avg${col}`]),
        ballsFaced: null,
        battingStrikeRate: null,
        centuries: c100,
        halfCenturies: c50,
        fours: null,
        sixes: null,
        bowlingInnings: null,
        ballsBowled: parseIntOrNull(fields[`deliveries${col}`]),
        runsConceded: null,
        wickets,
        bestBowling: fields[`best_bowling${col}`]
          ? stripWikiMarkup(fields[`best_bowling${col}`])
          : null,
        bowlingAverage: parseFloatOrNull(fields[`bowl_avg${col}`]),
        bowlingEconomy: null, // worked out in applyCorrections
        bowlingStrikeRate: null,
        fourWicketHauls: null,
        fiveWicketHauls: parseIntOrNull(fields[`fivefor${col}`]),
        tenWicketHauls: parseIntOrNull(fields[`tenfor${col}`]),
        catches,
        stumpings,
        runOuts: null,
      };
    }

    if (Object.keys(formats).length === 0) continue;

    const spanRaw = stripWikiMarkup(fields.international_span || '');
    const years = spanRaw.match(/\d{4}/g) || [];
    const startYear = years[0] ? Number.parseInt(years[0], 10) : null;
    const endYear = years[1] ? Number.parseInt(years[1], 10) : null;
    const active = spanRaw.toLowerCase().includes('present');

    const fullName = stripWikiMarkup(fields.name || p.title) || p.title;
    const nameParts = fullName.split(' ');
    const displayName =
      nameParts.length >= 2
        ? `${nameParts[0][0]}. ${nameParts.slice(1).join(' ')}`
        : fullName;

    const dobMatch = (fields.birth_date || '').match(/(\d{4})\|(\d{1,2})\|(\d{1,2})/);
    const dob = dobMatch
      ? `${dobMatch[1]}-${dobMatch[2].padStart(2, '0')}-${dobMatch[3].padStart(2, '0')}`
      : null;

    const cat =
      categoryByTitle.get(p.title.toLowerCase()) ??
      (wikitext.toLowerCase().includes('women\'s') ? 'WOMENS' : 'MENS');

    results.push({
      externalSource: 'wikipedia',
      externalPlayerId: String(p.pageid),
      wikipediaTitle: p.title,
      fullName,
      displayName,
      country,
      countryCode: code,
      competitionCategory: cat,
      role: detectRole(fields),
      battingStyle: stripWikiMarkup(fields.batting || '') || 'Right-handed',
      bowlingStyle: stripWikiMarkup(fields.bowling || '') || null,
      dateOfBirth: dob,
      careerStartYear: startYear,
      careerEndYear: endYear,
      active,
      imageUrl: p.thumbnail?.source || '/images/default-player.svg',
      imageSource: p.thumbnail?.source
        ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.pageimage || '')}`
        : 'Internal Silhouette',
      imageLicense: p.thumbnail?.source ? 'Wikimedia Commons (CC-BY-SA / PD)' : 'Internal Placeholder SVG',
      imageAttribution: p.thumbnail?.source ? 'Wikimedia Commons Contributors' : 'Wicket Royale',
      statsSource: 'Wikipedia Infobox / CC-BY-SA 4.0',
      statsSourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      statsSnapshotDate: nowIso,
      formats,
    });
  }

  return results;
}

async function main() {
  console.log('Fetching real international cricket players from Wikipedia & Wikidata...');
  const wikidataExtra = await fetchAdditionalWikidataTitles(950);
  console.log(`Wikidata returned ${wikidataExtra.length} candidate cricketer articles.`);

  const combined = new Map<string, { title: string; category: 'MENS' | 'WOMENS' }>();
  for (const item of [...CORE_PLAYERS, ...CORE_WOMENS, ...wikidataExtra]) {
    const key = item.title.replace(/_/g, ' ').toLowerCase();
    if (!combined.has(key)) {
      combined.set(key, item);
    }
  }

  const allCandidates = Array.from(combined.values());
  console.log(`Total unique candidates to fetch: ${allCandidates.length}`);

  const verified: VerifiedRealPlayerRecord[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < allCandidates.length; i += 20) {
    const batch = allCandidates.slice(i, i + 20);
    const parsed = await fetchBatchFromWikipedia(batch);
    for (const r of parsed) {
      if (!seenIds.has(r.externalPlayerId)) {
        seenIds.add(r.externalPlayerId);
        verified.push(r);
      }
    }
    if ((i / 20) % 5 === 0) {
      console.log(`Processed ${Math.min(i + 20, allCandidates.length)}/${allCandidates.length} -> ${verified.length} verified players`);
    }
  }

  const outPath = path.resolve(process.cwd(), 'database/imports/real-players-verified.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(await applyCorrections(verified), null, 2), 'utf-8');
  console.log(`Saved ${verified.length} verified real cricket players to ${outPath}`);
}

if (process.argv[1]?.endsWith('fetch-real-players.ts')) main().catch((err) => {
  console.error(err);
  process.exit(1);
});

