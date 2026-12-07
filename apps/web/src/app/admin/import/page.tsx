'use client';

import { useState } from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

interface ImportResult {
  totalRows: number;
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  rowErrors: { row: number; message: string }[];
}

export default function AdminImportPage() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [csv, setCsv] = useState(
    'playerCode,fullName,displayName,country,countryCode,role,careerStartYear,format,rarity,matches,runs,highestScore,battingAverage,battingStrikeRate,wickets,bowlingAverage,bowlingEconomy,catches\nWRP-9001,Aryan Deshmukh,A. Deshmukh,India,IND,BATSMAN,2019,T20I,EPIC,62,2180,104,41.9,144.2,,,,34'
  );
  const [mode, setMode] = useState<'UPSERT' | 'SKIP'>('UPSERT');
  const [result, setResult] = useState<ImportResult | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<ImportResult>('/admin/import/csv', {
        method: 'POST',
        body: JSON.stringify({ csv, mode }),
      });
      setResult(res);
      pushToast('success', `Processed ${res.totalRows} CSV rows.`);
    } catch (err) {
      pushToast('error', (err as Error).message);
    }
  }

  return (
    <AdminShell title="Bulk CSV Import">
      <div className="flex flex-wrap gap-gutter-md">
        <a
          href={`${apiBase}/admin/import/template`}
          className="px-gutter-lg py-gutter-sm rounded bg-dark-surface-container-high border border-royal-gold text-label-md font-semibold"
        >
          Download CSV Template
        </a>
        <a
          href={`${apiBase}/admin/players/export`}
          className="px-gutter-lg py-gutter-sm rounded bg-dark-surface-container-high border border-dark-outline-variant text-label-md font-semibold"
        >
          Export Players CSV
        </a>
      </div>

      <form
        onSubmit={handleImport}
        className="p-gutter-xl rounded-md bg-dark-surface-container-low border border-dark-outline-variant space-y-gutter-md"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm">Paste CSV Data</h2>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'UPSERT' | 'SKIP')}
            className="px-gutter-md py-1 rounded bg-dark-surface border border-dark-outline-variant text-body-sm"
          >
            <option value="UPSERT">Insert &amp; Update Duplicates</option>
            <option value="SKIP">Skip Duplicates</option>
          </select>
        </div>
        <textarea
          rows={8}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          className="w-full p-gutter-md rounded bg-dark-surface border border-dark-outline-variant font-mono text-body-sm"
        />
        <button
          type="submit"
          className="px-gutter-xl py-gutter-sm rounded bg-royal-gold text-midnight-navy font-label font-semibold"
        >
          Run CSV Import
        </button>
      </form>

      {result && (
        <div className="p-gutter-lg rounded-md bg-dark-surface-container-low border border-success space-y-gutter-sm">
          <h3 className="font-headline text-headline-sm">Import Summary</h3>
          <p className="font-mono text-body-sm">
            Total: {result.totalRows} • Inserted: {result.insertedCount} • Updated: {result.updatedCount} • Skipped: {result.skippedCount} • Errors: {result.errorCount}
          </p>
          {result.rowErrors.length > 0 && (
            <ul className="text-body-sm text-dark-error list-disc pl-5">
              {result.rowErrors.map((e, i) => (
                <li key={i}>
                  Row {e.row}: {e.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </AdminShell>
  );
}

