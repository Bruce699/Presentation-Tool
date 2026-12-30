const curveControls = () => ({
  x1: [0.5, 0, 1, 0.01],
  y1: [0, -1, 2, 0.01],
  x2: [0, 0, 1, 0.01],
  y2: [1, -1, 2, 0.01],
});

export const searchDefaultsRevision = '2026-10-23-prompt-gray-2s';
export const searchTransitionRevision = '2026-10-23-dismiss200-shrink300';

export const searchControls = {
  bar: {
    widthPercent: [60, 30, 100, 1],
    durationMs: [300, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
    ...curveControls(),
  },
  contentBlur: {
    _collapsed: true,
    amountPx: [8, 0, 24, 0.5],
    durationMs: [200, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
    ...curveControls(),
  },
  contentFade: {
    _collapsed: true,
    durationMs: [200, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
    ...curveControls(),
  },
  iconMove: {
    _collapsed: true,
    durationMs: [300, 0, 4000, 10],
    delayMs: [0, 0, 3000, 10],
    ...curveControls(),
  },
  promptBlur: {
    _collapsed: true,
    amountPx: [5, 0, 24, 0.5],
    durationMs: [440, 0, 4000, 10],
    delayMs: [100, 0, 3000, 10],
    ...curveControls(),
  },
  promptFade: {
    _collapsed: true,
    durationMs: [300, 0, 4000, 10],
    delayMs: [100, 0, 3000, 10],
    ...curveControls(),
  },
  promptGradient: {
    _collapsed: true,
    durationMs: [500, 0, 4000, 10],
    delayMs: [100, 0, 3000, 10],
    settleToGray: true,
    blueHoldMs: [2000, 0, 4000, 10],
    fadeToGrayMs: [500, 0, 2000, 10],
    settledColor: '#9aa0a6',
    ...curveControls(),
  },
  restore: {
    _collapsed: true,
    bar: {
      _collapsed: true,
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
    iconMove: {
      _collapsed: true,
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
    contentBlur: {
      _collapsed: true,
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
    contentFade: {
      _collapsed: true,
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
    promptBlur: {
      _collapsed: true,
      amountPx: [5, 0, 24, 0.5],
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
    promptFade: {
      _collapsed: true,
      durationMs: [200, 0, 4000, 10],
      delayMs: [0, 0, 3000, 10],
      ...curveControls(),
    },
  },
  playback: {
    _collapsed: true,
    speed: [1, 0.25, 3, 0.05],
  },
  replay: { type: 'action', label: 'Replay Search transition' },
  close: { type: 'action', label: 'Close Search' },
  resetDefaults: { type: 'action', label: 'Reset Search timing' },
};

export function applySearchTransitionDefaults(values) {
  const timed = (effect, durationMs) => ({
    ...effect, durationMs, delayMs: 0, x1: 0.5, y1: 0, x2: 0, y2: 1,
  });
  return {
    ...values,
    bar: timed(values.bar, 300),
    contentBlur: timed(values.contentBlur, 200),
    contentFade: timed(values.contentFade, 200),
    iconMove: timed(values.iconMove, 300),
    restore: Object.fromEntries(Object.entries(values.restore).map(([name, effect]) => [name, timed(effect, 200)])),
  };
}

export function searchEase({ x1 = 0.5, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
}

export function searchMotionStyles(values) {
  const speed = values.playback.speed;
  const ms = value => `${value / speed}ms`;
  const vars = {};
  const effects = {
    bar: values.bar,
    'content-blur': values.contentBlur,
    'content-fade': values.contentFade,
    'icon-move': values.iconMove,
    'prompt-blur': values.promptBlur,
    'prompt-fade': values.promptFade,
    'prompt-gradient': values.promptGradient,
    'restore-bar': values.restore.bar,
    'restore-icon-move': values.restore.iconMove,
    'restore-content-blur': values.restore.contentBlur,
    'restore-content-fade': values.restore.contentFade,
    'restore-prompt-blur': values.restore.promptBlur,
    'restore-prompt-fade': values.restore.promptFade,
  };
  for (const [name, effect] of Object.entries(effects)) {
    const prefix = `--search-${name}`;
    vars[`${prefix}-ease`] = searchEase(effect);
    if ('durationMs' in effect) vars[`${prefix}-duration`] = ms(effect.durationMs);
    if ('delayMs' in effect) vars[`${prefix}-delay`] = ms(effect.delayMs);
    if ('amountPx' in effect) vars[`${prefix}-amount`] = `${effect.amountPx}px`;
  }
  vars['--search-bar-width'] = `${values.bar.widthPercent}%`;
  vars['--search-prompt-gradient-blue-hold'] = ms(values.promptGradient.blueHoldMs);
  vars['--search-prompt-gradient-fade-to-gray'] = ms(values.promptGradient.fadeToGrayMs);
  vars['--search-prompt-gradient-settled-color'] = values.promptGradient.settledColor;
  vars['--search-prompt-gradient-settle-delay'] = ms(
    values.promptGradient.delayMs + values.promptGradient.durationMs + values.promptGradient.blueHoldMs,
  );
  vars['--search-prompt-gradient-settle-animation'] = values.promptGradient.settleToGray ? 'searchPromptToGray' : 'none';
  vars['--search-prompt-resting-color'] = values.promptGradient.settleToGray ? values.promptGradient.settledColor : 'var(--dn-color-gemini-blue)';
  return vars;
}
