'use client';

/**
 * Designed Cricket Stadium & Pitch Arena backdrop so the Main Lobby and
 * game screens feel like an authentic cricket strategy game rather than a plain website.
 * All foreground HUD panels sit on top with crisp light surfaces and dark #0F172A text.
 */
export function StadiumArenaBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, #86efac 0%, #4ade80 28%, #22c55e 58%, #166534 100%)',
      }}
    >
      {/* Mowed Stadium Turf Alternating Stripes */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,255,255,0.35) 0px, rgba(255,255,255,0.35) 48px, rgba(20,83,45,0.18) 48px, rgba(20,83,45,0.18) 96px)',
        }}
      />

      {/* Stadium Crowd Ring & Top Floodlight Glow */}
      <div
        className="absolute inset-x-0 top-0 h-28 opacity-45"
        style={{
          background:
            'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(22,101,52,0) 100%)',
        }}
      />
      <div
        className="absolute -top-16 left-8 w-56 h-56 rounded-full opacity-55"
        style={{
          background: 'radial-gradient(circle, rgba(254,249,195,0.9) 0%, rgba(254,249,195,0) 70%)',
        }}
      />
      <div
        className="absolute -top-16 right-8 w-56 h-56 rounded-full opacity-55"
        style={{
          background: 'radial-gradient(circle, rgba(254,249,195,0.9) 0%, rgba(254,249,195,0) 70%)',
        }}
      />

      {/* Cricket Ground Markings SVG (Boundary Rope, 30-yard Circle, 22-yard Pitch & Stumps) */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-80"
      >
        {/* Outer Boundary Rope */}
        <ellipse
          cx="600"
          cy="370"
          rx="545"
          ry="315"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeDasharray="14 8"
          opacity="0.75"
        />

        {/* 30-Yard Inner Fielding Circle */}
        <ellipse
          cx="600"
          cy="370"
          rx="330"
          ry="195"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeDasharray="10 10"
          opacity="0.6"
        />

        {/* 22-Yard Cricket Pitch Strip */}
        <rect
          x="535"
          y="230"
          width="130"
          height="280"
          rx="10"
          fill="#E7D3A7"
          stroke="#B8860B"
          strokeWidth="3"
          opacity="0.92"
        />

        {/* Pitch Crease Lines (Top & Bottom) */}
        <line x1="520" y1="265" x2="680" y2="265" stroke="#FFFFFF" strokeWidth="3" />
        <line x1="548" y1="248" x2="652" y2="248" stroke="#FFFFFF" strokeWidth="2.5" />
        <line x1="520" y1="475" x2="680" y2="475" stroke="#FFFFFF" strokeWidth="3" />
        <line x1="548" y1="492" x2="652" y2="492" stroke="#FFFFFF" strokeWidth="2.5" />

        {/* Top Stumps */}
        <g stroke="#92400E" strokeWidth="3" strokeLinecap="round">
          <line x1="592" y1="234" x2="592" y2="248" />
          <line x1="600" y1="234" x2="600" y2="248" />
          <line x1="608" y1="234" x2="608" y2="248" />
          <line x1="591" y1="234" x2="609" y2="234" stroke="#B8860B" strokeWidth="2.5" />
        </g>

        {/* Bottom Stumps */}
        <g stroke="#92400E" strokeWidth="3" strokeLinecap="round">
          <line x1="592" y1="492" x2="592" y2="506" />
          <line x1="600" y1="492" x2="600" y2="506" />
          <line x1="608" y1="492" x2="608" y2="506" />
          <line x1="591" y1="492" x2="609" y2="492" stroke="#B8860B" strokeWidth="2.5" />
        </g>
      </svg>
    </div>
  );
}

