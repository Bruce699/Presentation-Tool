import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './search-morph.css';

const returnLabels = {
  en: 'Return to navigation', ja: 'ナビゲーションに戻る',
  fr: 'Revenir à la navigation', de: 'Zur Navigation zurückkehren',
};
const localeCodes = { en: 'en-US', ja: 'ja', fr: 'fr', de: 'de' };

// Rendered size over layout size: covers CSS zoom and the presentation stage's scale transform.
function cssZoom(element) {
  const width = element.offsetWidth;
  const zoom = width ? element.getBoundingClientRect().width / width : 1;
  return Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
}

function cssMilliseconds(style, name) {
  const raw = style.getPropertyValue(name).trim();
  const number = parseFloat(raw) || 0;
  return raw.endsWith('ms') ? number : raw.endsWith('s') ? number * 1000 : number;
}

/** Keep the Store pill and its crisp end icons continuous through the search morph. */
export function SearchMorph({ surface, code, label, prompt, supportLabel, supportPrompt, logo, icon, supportIcon, replayToken, closeToken, resetToken, tuning, onSubmit, children }) {
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const navigationRef = useRef(null);
  const inputRef = useRef(null);
  const activeRef = useRef(false);
  const pendingReplayRef = useRef(false);
  const returnFocusRef = useRef(false);
  const replayFrameRef = useRef(null);
  const openRef = useRef(null);
  const modeRef = useRef('search');
  const triggerRef = useRef(null);
  const [mode, setMode] = useState('search');
  const [searchOpen, setSearchOpen] = useState(false);
  const [active, setActive] = useState(false);
  const [query, setQuery] = useState('');
  const [promptRevision, setPromptRevision] = useState(0);
  const [geometry, setGeometry] = useState({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const tokensRef = useRef({ replayToken, closeToken, resetToken });
  const formId = `store-search-${code}`;

  const measure = useCallback(() => {
    const stage = stageRef.current;
    const bar = navigationRef.current?.firstElementChild;
    if (!stage || !bar) return;
    const zoom = cssZoom(stage);
    const barRect = bar.getBoundingClientRect();
    const brandRect = bar.querySelector('.brand-button')?.getBoundingClientRect();
    const searchRect = bar.querySelector('.utility-search .utility-button')?.getBoundingClientRect();
    const next = {
      width: stage.getBoundingClientRect().width / zoom,
      // A tilted bar's screen bounds include its diagonal span.
      height: bar.offsetHeight,
      brandLeft: brandRect?.width ? (brandRect.left - barRect.left) / zoom : 16,
      brandY: brandRect?.height ? (brandRect.top + brandRect.height / 2 - barRect.top) / zoom : 30,
      brandWidth: brandRect?.width ? brandRect.width / zoom : 32,
      brandHeight: brandRect?.height ? brandRect.height / zoom : 32,
      searchRight: searchRect?.width ? (barRect.right - searchRect.right) / zoom : 16,
      searchY: searchRect?.height ? (searchRect.top + searchRect.height / 2 - barRect.top) / zoom : 30,
      searchWidth: searchRect?.width ? searchRect.width / zoom : 40,
      searchHeight: searchRect?.height ? searchRect.height / zoom : 40,
    };
    setGeometry(previous => Object.keys(next).every(key => Math.abs((previous[key] ?? -100) - next[key]) < 0.1) ? previous : next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (stageRef.current) observer.observe(stageRef.current);
    if (navigationRef.current?.firstElementChild) observer.observe(navigationRef.current.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  const openInput = useCallback((nextMode, trigger) => {
    if (!activeRef.current) measure();
    if (nextMode !== modeRef.current) setQuery('');
    if (trigger) triggerRef.current = trigger;
    else if (!triggerRef.current?.isConnected || nextMode !== modeRef.current) {
      triggerRef.current = navigationRef.current?.querySelector(nextMode === 'support' ? '.support-button' : '.utility-search .utility-button');
    }
    modeRef.current = nextMode;
    setMode(nextMode);
    returnFocusRef.current = false;
    activeRef.current = true;
    setActive(true);
    setSearchOpen(true);
    setPromptRevision(value => value + 1);
  }, [measure]);
  const openSearch = useCallback(trigger => openInput('search', trigger), [openInput]);
  const openSupport = useCallback(trigger => openInput('support', trigger), [openInput]);
  openRef.current = () => openInput(modeRef.current);

  const closeSearch = useCallback((returnFocus = true, preserveReplay = false) => {
    if (!preserveReplay) {
      pendingReplayRef.current = false;
      cancelAnimationFrame(replayFrameRef.current);
    }
    returnFocusRef.current = returnFocus;
    inputRef.current?.blur();
    setSearchOpen(false);
  }, []);

  useLayoutEffect(() => {
    if (searchOpen) inputRef.current?.focus({ preventScroll: true });
  }, [searchOpen, promptRevision]);

  useEffect(() => {
    const previous = tokensRef.current;
    tokensRef.current = { replayToken, closeToken, resetToken };
    if (previous.closeToken !== closeToken || previous.resetToken !== resetToken) {
      pendingReplayRef.current = false;
      closeSearch(false);
    } else if (previous.replayToken !== replayToken) {
      setQuery('');
      if (activeRef.current) {
        pendingReplayRef.current = true;
        closeSearch(false, true);
      } else openRef.current?.();
    }
  }, [replayToken, closeToken, resetToken, closeSearch]);

  useEffect(() => {
    if (!active || searchOpen) return;
    const style = getComputedStyle(frameRef.current);
    const groups = ['bar', 'icon-move', 'content-blur', 'content-fade', 'prompt-blur', 'prompt-fade'];
    const duration = reducedMotion ? 0 : Math.max(...groups.map(group =>
      cssMilliseconds(style, `--search-restore-${group}-duration`) + cssMilliseconds(style, `--search-restore-${group}-delay`)));
    const timer = setTimeout(() => {
      activeRef.current = false;
      setActive(false);
      if (pendingReplayRef.current) {
        pendingReplayRef.current = false;
        replayFrameRef.current = requestAnimationFrame(() => openRef.current?.());
      } else if (returnFocusRef.current) {
        replayFrameRef.current = requestAnimationFrame(() => {
          const navigation = navigationRef.current;
          const trigger = triggerRef.current?.isConnected ? triggerRef.current
            : navigation?.querySelector(modeRef.current === 'support' ? '.support-button' : '.utility-search .utility-button') || navigation?.querySelector('.brand-button');
          trigger?.focus({ preventScroll: true });
        });
      }
    }, duration);
    return () => clearTimeout(timer);
  }, [active, searchOpen, tuning, reducedMotion]);

  useEffect(() => () => cancelAnimationFrame(replayFrameRef.current), []);

  useEffect(() => {
    if (!searchOpen) return;
    const outside = event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.search-morph-stage, .dialkit-panel, .toolbar, [data-dialkit]')) return;
      closeSearch(false);
    };
    const escape = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        pendingReplayRef.current = false;
        closeSearch();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [searchOpen, closeSearch]);

  const style = geometry.width ? {
    '--search-normal-width': `${geometry.width}px`,
    '--search-normal-height': `${geometry.height}px`,
    '--search-origin-brand-left': `${geometry.brandLeft}px`,
    '--search-origin-brand-y': `${geometry.brandY}px`,
    '--search-origin-brand-width': `${geometry.brandWidth}px`,
    '--search-origin-brand-height': `${geometry.brandHeight}px`,
    '--search-origin-icon-right': `${geometry.searchRight}px`,
    '--search-origin-icon-y': `${geometry.searchY}px`,
    '--search-origin-icon-width': `${geometry.searchWidth}px`,
    '--search-origin-icon-height': `${geometry.searchHeight}px`,
  } : undefined;

  const activeLabel = mode === 'support' ? supportLabel || label : label;
  const activePrompt = mode === 'support' ? supportPrompt || prompt : prompt;

  return <div className={`search-morph-stage ${active ? 'is-active' : ''} ${searchOpen ? 'is-search-open' : ''}`} data-input-mode={mode} style={style} ref={stageRef}>
    <div className="search-morph-frame" ref={frameRef}>
      <div className="search-morph-surface">{surface}</div>
      <div className="search-morph-navigation" ref={navigationRef} inert={active || undefined} aria-hidden={active || undefined}>
        {children({ openSearch, openSupport, searchOpen })}
      </div>
      <div className="search-morph-layer" inert={!searchOpen || undefined} aria-hidden={!searchOpen}>
        <button type="button" className="brand-button search-morph-brand" aria-label={returnLabels[code] || returnLabels.en} onClick={() => closeSearch()}>{logo}</button>
        <form className="search-morph-form" id={formId} action={mode === 'support' ? 'https://support.google.com/store/search' : 'https://store.google.com/search'} method="get" target="_blank" onSubmit={event => {
          if (!query.trim()) { event.preventDefault(); inputRef.current?.focus(); return; }
          if (onSubmit) { event.preventDefault(); onSubmit(query.trim(), mode); }
        }}>
          <label className="search-morph-field">
            <span key={promptRevision} className="search-morph-prompt" aria-hidden="true" hidden={query.length > 0}>{activePrompt}</span>
            <input ref={inputRef} name="q" value={query} onChange={event => setQuery(event.target.value)} aria-label={activeLabel} autoComplete="off" spellCheck="false" />
          </label>
          <input type="hidden" name="hl" value={mode === 'support' ? code : localeCodes[code] || code} />
        </form>
        {/* In support mode the icon blurs over to supportIcon as the input opens (see nav-bar.css). */}
        <button type="submit" form={formId} className="utility-button search-morph-icon" aria-label={activeLabel}>
          {supportIcon ? <>
            <span className="search-morph-icon-face is-search">{icon}</span>
            <span className="search-morph-icon-face is-support">{supportIcon}</span>
          </> : icon}
        </button>
      </div>
    </div>
  </div>;
}
