import React from 'react';

export default function BrandLogo({ size = 32 }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '11px',
        userSelect: 'none',
      }}
    >
      {/* Aperture Split Kite Mark */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
      >
        <polygon points="30,6 10,32 30,58" fill="var(--accent-secondary)" />
        <polygon points="34,6 54,32 34,46" fill="var(--accent-primary)" />
        <polygon
          points="34,50 44,43 34,58"
          fill="var(--accent-primary)"
          opacity="0.82"
        />
      </svg>

      {/* Wordmark */}
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: '1.35rem',
          letterSpacing: '-0.03em',
          color: 'var(--text-primary)',
          lineHeight: 1,
        }}
      >
        PDF<span style={{ color: 'var(--accent-primary)' }}>PageKite</span>
      </span>
    </div>
  );
}