import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

interface Player {
  wikipediaTitle: string;
  countryCode: string;
  careerStartYear: number | null;
  careerEndYear: number | null;
  active: boolean;
  dateOfBirth: string | null;
  formats: Record<string, Record<string, number | null>>;
}
const players = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../database/imports/real-players-verified.json'), 'utf-8')
) as Player[];
const country = (title: string) => players.find((p) => p.wikipediaTitle === title)?.countryCode;

describe('Player card data', () => {
  it('has the right team for players the import got wrong', () => {
    expect({
      lara: country('Brian Lara'), abd: country('AB de Villiers'), kane: country('Kane Williamson'),
      buttler: country('Jos Buttler'), flower: country('Andy Flower'), tait: country('Shaun Tait'),
      maharaj: country('Keshav Maharaj'), rashid: country('Rashid Khan'),
    }).toEqual({ lara: 'WI', abd: 'RSA', kane: 'NZ', buttler: 'ENG', flower: 'ZIM', tait: 'AUS', maharaj: 'RSA', rashid: 'AFG' });
  });

  it('has no impossible figures', () => {
    for (const p of players) {
      if (p.careerStartYear && p.careerEndYear) expect(p.careerEndYear, p.wikipediaTitle).toBeGreaterThanOrEqual(p.careerStartYear);
      if (p.careerStartYear && p.dateOfBirth) {
        const age = p.careerStartYear - Number(p.dateOfBirth.slice(0, 4));
        expect(age, p.wikipediaTitle).toBeGreaterThan(12);
        expect(age, p.wikipediaTitle).toBeLessThan(50);
      }
      for (const s of Object.values(p.formats)) {
        expect(s.matches, p.wikipediaTitle).toBeLessThanOrEqual(500);
        if (s.runs !== null && s.highestScore !== null) expect(s.highestScore, p.wikipediaTitle).toBeLessThanOrEqual(s.runs);
        if (s.bowlingEconomy) expect(s.bowlingEconomy, p.wikipediaTitle).toBeLessThan(12);
      }
    }
  });
});
