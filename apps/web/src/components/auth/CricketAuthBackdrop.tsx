'use client';

export function CricketAuthBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden bg-light-surface"
    >
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-20"
      >
        {/* Stadium Boundary Oval */}
        <ellipse
          cx="600"
          cy="400"
          rx="540"
          ry="340"
          fill="#F8FAFC"
          stroke="#166534"
          strokeWidth="3"
          strokeDasharray="10 8"
        />
        {/* 30-yard Inner Circle */}
        <ellipse
          cx="600"
          cy="400"
          rx="320"
          ry="210"
          fill="none"
          stroke="#166534"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        {/* Cricket Pitch Strip */}
        <rect
          x="555"
          y="250"
          width="90"
          height="300"
          rx="4"
          fill="#FFFFFF"
          stroke="#B8860B"
          strokeWidth="2"
        />
        {/* Crease Lines */}
        <line x1="535" y1="290" x2="665" y2="290" stroke="#166534" strokeWidth="2" />
        <line x1="535" y1="510" x2="665" y2="510" stroke="#166534" strokeWidth="2" />

        {/* Left Decorative Bat & Ball */}
        <g transform="translate(150, 260) rotate(-18)">
          <rect x="26" y="0" width="8" height="44" rx="3" fill="#0F172A" />
          <rect x="18" y="44" width="24" height="96" rx="4" fill="#F8FAFC" stroke="#B8860B" strokeWidth="3" />
          <circle cx="75" cy="110" r="14" fill="#DC2626" />
        </g>

        {/* Right Decorative Stumps */}
        <g transform="translate(960, 320)">
          <rect x="0" y="0" width="8" height="110" rx="2" fill="#B8860B" />
          <rect x="20" y="0" width="8" height="110" rx="2" fill="#B8860B" />
          <rect x="40" y="0" width="8" height="110" rx="2" fill="#B8860B" />
          <rect x="-2" y="-6" width="24" height="5" rx="2" fill="#0F172A" />
          <rect x="26" y="-6" width="24" height="5" rx="2" fill="#0F172A" />
        </g>
      </svg>
    </div>
  );
}

