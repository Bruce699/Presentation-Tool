import { resolveDialValues } from 'dialkit/store';
import { navigationControls, darkColors } from './tuning.js';

// Keep the approved visual design independent of persisted animation controls.
const approved = resolveDialValues(navigationControls, {});

// Capture existing visual adjustments without registering the retired panel.
export function loadNavigationDesign() {
  try {
    const stored = JSON.parse(localStorage.getItem('dialkit:google-store-navigation-v1'));
    if (!stored || stored.version !== 1 || !stored.values || typeof stored.values !== 'object' || Array.isArray(stored.values)) {
      return approved;
    }
    const design = resolveDialValues(navigationControls, stored.values);
    return localStorage.getItem('smart-navigation:dark-palette') === 'true'
      ? { ...design, colors: { ...approved.colors } }
      : design;
  } catch {
    return approved;
  }
}

export const animationDefaultsRevision = '2026-10-23-blur440-gradient500';

export const animationControls = {
  blurIn: {
    durationMs: [440, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
  },
  colorGradient: {
    durationMs: [500, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
    blueHoldMs: [1000, 0, 4000, 10],
    fadeToTextMs: [500, 0, 2000, 10],
  },
  support: {
    _collapsed: true,
    delayMs: [1000, 0, 3000, 10],
    rollMs: [500, 0, 1500, 10],
    shortcutHoldMs: [5000, 1000, 10000, 100],
  },
  playback: {
    _collapsed: true,
    speed: [1, 0.25, 3, 0.05],
    startDelayMs: [0, 0, 3000, 10],
    staggerMs: [70, 0, 300, 10],
    cycleShortcuts: true,
  },
  replay: { type: 'action', label: 'Replay transition' },
  resetDefaults: { type: 'action', label: 'Reset animation timing' },
};

// The navigation keeps its approved motion while DialKit focuses on Search.
export function loadAnimationTiming() {
  try {
    const stored = JSON.parse(localStorage.getItem('dialkit:navigation-animation-v1'));
    if (stored?.version === 1 && stored.values && typeof stored.values === 'object' && !Array.isArray(stored.values)) {
      return resolveDialValues(animationControls, stored.values);
    }
  } catch {}
  return resolveDialValues(animationControls, {});
}

export function composeAnimationTuning(values, dark = false, design = approved) {
  return {
    ...design,
    colors: { ...design.colors, ...(dark ? darkColors : {}) },
    motion: {
      ...design.motion,
      blurDuration: values.blurIn.durationMs,
      blurDelay: values.blurIn.delayMs,
      labelDuration: values.blurIn.durationMs,
      gradientDuration: values.colorGradient.durationMs,
      gradientDelay: values.colorGradient.delayMs,
      blueDuration: values.colorGradient.blueHoldMs,
      settleDuration: values.colorGradient.fadeToTextMs,
      iconDuration: values.colorGradient.durationMs,
      supportDelay: values.support.delayMs,
      rollDuration: values.support.rollMs,
      shortcutHold: values.support.shortcutHoldMs,
      playbackSpeed: values.playback.speed,
      initialDelay: values.playback.startDelayMs,
      stagger: values.playback.staggerMs,
      cycleShortcuts: values.playback.cycleShortcuts,
    },
  };
}
