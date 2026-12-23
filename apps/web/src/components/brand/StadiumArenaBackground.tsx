'use client';

/** Night match backdrop: floodlights, stands, turf and pitch. Decorative only. */
export function StadiumArenaBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-light-surface">
      <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full">
        {[250, 934].map((x) => (
          <g key={x} className="hidden lg:block">
            <path d={`M${x + 48} 180 V372`} stroke="#2A3A73" strokeWidth="8" />
            <rect x={x - 18} y="112" width="132" height="80" rx="8" fill="#1E2D61" />
            {Array.from({ length: 15 }, (_, i) => (
              <circle key={i} cx={x + (i % 5) * 24} cy={130 + Math.floor(i / 5) * 22} r="8" fill="#FFF6D6" />
            ))}
          </g>
        ))}
        <path d="M0 372 Q640 300 1280 372 V430 H0Z" fill="#14204A" />
        <path d="M0 398 Q640 330 1280 398" fill="none" stroke="#2A3A73" strokeWidth="6" strokeDasharray="3 7" />
        <path d="M0 420 Q640 356 1280 420" fill="none" stroke="#2A3A73" strokeWidth="6" strokeDasharray="4 6" />
        <path d="M0 440 Q640 384 1280 440 V720 H0Z" fill="#134A33" />
        <path d="M0 500 Q640 440 1280 500 V566 Q640 500 0 566Z" fill="#165539" />
        <path d="M0 640 Q640 566 1280 640 V720 H0Z" fill="#165539" />
        <path d="M-40 520 Q640 380 1320 520" fill="none" stroke="#F2F4FB" strokeWidth="3" opacity=".55" />
        <path d="M560 470 H720 L800 720 H480Z" fill="#B99B66" />
        <path d="M548 500 H732" stroke="#F2F4FB" strokeWidth="3" />
      </svg>
    </div>
  );
}
