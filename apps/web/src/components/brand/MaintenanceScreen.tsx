'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { StadiumArenaBackground } from './StadiumArenaBackground';

export interface MaintenancePlayerItem {
  id: string;
  playerName: string;
  countryCode: string;
  role: string;
  format: string;
  rarity: string;
  overallRating: number;
  matches: number | null;
  runs: number | null;
  wickets: number | null;
  battingAverage: number | null;
  bowlingAverage: number | null;
}

export interface MaintenanceStateDTO {
  enabled: boolean;
  endsAt: string | null;
  title: string;
  gameNews: string;
  updateInfo: string;
  cricketDataNote: string;
  recentCricketData?: MaintenancePlayerItem[];
}

function formatCountdown(msRemaining: number): { hh: string; mm: string; ss: string; expired: boolean } {
  if (msRemaining <= 0) {
    return { hh: '00', mm: '00', ss: '00', expired: true };
  }
  const totalSec = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    hh: String(hours).padStart(2, '0'),
    mm: String(mins).padStart(2, '0'),
    ss: String(secs).padStart(2, '0'),
    expired: false,
  };
}

export function MaintenanceScreen({
  data,
  onRefresh,
}: {
  data: MaintenanceStateDTO;
  onRefresh?: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = data.endsAt ? new Date(data.endsAt).getTime() : 0;
  const remaining = targetMs > 0 ? Math.max(0, targetMs - now) : 0;
  const countdown = formatCountdown(remaining);

  return (
    <main className="relative min-h-screen p-4 sm:p-6 lg:p-8 flex items-center justify-center text-[#0F172A]">
      <StadiumArenaBackground />

      <div className="relative z-10 w-full max-w-5xl space-y-5">
        {/* Main Header + Countdown Timer */}
        <section className="rounded-xl border-2 border-[#B8860B] bg-white/95 p-6 shadow-xl text-center">
          <div className="inline-flex items-center gap-2 rounded-sm border border-[#B8860B] bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-[#0F172A]">
            <span>Pitch Maintenance Mode</span>
          </div>

          <h1 className="mt-3 font-headline text-2xl sm:text-3xl font-black text-[#0F172A]">
            {data.title}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#334155]">
            Our groundskeepers are preparing the stadium pitch. Matches will resume shortly.
          </p>

          {/* Countdown Timer Boxes */}
          <div className="mt-5 flex items-center justify-center gap-3">
            {data.endsAt && !countdown.expired ? (
              <>
                {[
                  ['Hours', countdown.hh],
                  ['Minutes', countdown.mm],
                  ['Seconds', countdown.ss],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="min-w-[78px] rounded-md border-2 border-[#B8860B] bg-[#FEF9E7] px-3 py-2.5 shadow-sm"
                  >
                    <div className="font-mono text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums">
                      {val}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#334155]">
                      {label}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-md border-2 border-[#166534] bg-emerald-100 px-5 py-2.5 text-sm font-black text-[#0F172A]">
                Resuming Shortly — Refresh to Check Stadium Status
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="rounded-md border-2 border-[#166534] bg-emerald-200 px-5 py-2 text-xs font-black text-[#0F172A] hover:bg-emerald-300 cursor-pointer"
              >
                Refresh Status
              </button>
            )}
            <Link
              href="/login"
              className="rounded-md border-2 border-[#B8860B] bg-amber-200 px-5 py-2 text-xs font-black text-[#0F172A] hover:bg-amber-300"
            >
              Admin Sign In
            </Link>
          </div>
        </section>

        {/* News & Update Info */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article className="rounded-xl border-2 border-[#B8860B] bg-white/95 p-5 shadow-md space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-sm bg-amber-200 border border-[#B8860B] px-2 py-0.5 text-[10px] font-black uppercase text-[#0F172A]">
                Game News
              </span>
              <h2 className="font-headline text-base font-black text-[#0F172A]">
                Latest from Wicket Royale
              </h2>
            </div>
            <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-line">
              {data.gameNews}
            </p>
          </article>

          <article className="rounded-xl border-2 border-[#166534] bg-white/95 p-5 shadow-md space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-sm bg-emerald-200 border border-[#166534] px-2 py-0.5 text-[10px] font-black uppercase text-[#0F172A]">
                Update Info
              </span>
              <h2 className="font-headline text-base font-black text-[#0F172A]">
                What&apos;s New in This Patch
              </h2>
            </div>
            <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-line">
              {data.updateInfo}
            </p>
          </article>
        </section>

        {/* Recent Cricket Data */}
        <section className="rounded-xl border-2 border-[#B8860B] bg-white/95 p-5 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-sm bg-sky-100 border border-sky-700 px-2 py-0.5 text-[10px] font-black uppercase text-[#0F172A]">
                Recent Cricket Data
              </span>
              <h2 className="mt-1 font-headline text-base font-black text-[#0F172A]">
                Synced Player &amp; Match Statistics
              </h2>
            </div>
            <p className="text-xs font-medium text-[#334155]">{data.cricketDataNote}</p>
          </div>

          {data.recentCricketData && data.recentCricketData.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.recentCricketData.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-300 bg-slate-50 p-3 flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0F172A] truncate">
                      {p.playerName}
                    </span>
                    <span className="rounded bg-amber-200 border border-[#B8860B] px-1.5 py-0.5 text-[10px] font-black text-[#0F172A] shrink-0">
                      OVR {p.overallRating}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#334155]">
                    {p.countryCode} • {p.format} • {p.rarity}
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-200 text-[11px] font-mono text-[#0F172A]">
                    <span>MAT: {p.matches ?? '-'}</span>
                    <span>RUNS: {p.runs ?? '-'}</span>
                    <span>WKTS: {p.wickets ?? '-'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#334155]">Cricket card database stats are up to date.</p>
          )}
        </section>
      </div>
    </main>
  );
}

