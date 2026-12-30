import React from 'react';

/** AI search: a magnifier opened at the top right for a four-point sparkle. Draws in currentColor. */
export function AiSearchIcon({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path d="M15.8 8.45 A6 6 0 1 1 11.55 4.2" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M14.4 14.4 L20 20" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M18.5 1.5 C18.9 3.6 19.9 4.6 22 5 C19.9 5.4 18.9 6.4 18.5 8.5 C18.1 6.4 17.1 5.4 15 5 C17.1 4.6 18.1 3.6 18.5 1.5Z" fill="currentColor" />
    </svg>
  );
}
