// English Google Store smart navigation bar, from the Work Showcase 2027 prototype.
// SmartBar is kept as in the prototype; only the multi-language canvas, toolbar,
// context input and DialKit panel are left out. Design and timing use the approved defaults.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { resolveDialValues } from 'dialkit/store';
import { GoogleMark } from './GoogleMark.jsx';
import { StoreIcon } from './StoreIcon.jsx';
import { SupportTicker } from './SupportTicker.jsx';
import { MoreMotionButton } from './MoreMotionButton.jsx';
import { SearchMorph } from './SearchMorph.jsx';
import { FlipLayout } from './FlipLayout.jsx';
import { AppsLauncher } from './AppsLauncher.jsx';
import { AiSearchIcon } from './AiSearchIcon.jsx';
import { navigationControls, tuningStyles } from './tuning.js';
import { animationControls, composeAnimationTuning } from './animation-timing.js';
import { searchControls, searchMotionStyles } from './search-timing.js';
import { locales, defaultCategoryOrder } from './content.js';
import './nav-bar.css';
import './motion.css';

const storeEnglish = {
  ...locales.en,
  categories: { ...locales.en.categories, glasses: 'Glasses' },
  shortcuts: {
    ...locales.en.shortcuts,
    checkStudent: { ...locales.en.shortcuts.student, label: 'Check student discount' },
    compareAudio: { ...locales.en.shortcuts.audio, label: 'Compare spatial audio' },
    arrival: { ...locales.en.shortcuts.arrival, label: 'Your Pixel arrives in 2 days' },
  },
};

const SEARCH_PROMPTS = {
  en: 'Ask me anything…',
  ja: '何でも聞いてください…',
  de: 'Fragen Sie mich alles…',
};
const SUPPORT_PROMPTS = {
  en: 'How can I help?',
  ja: '何かお手伝いできますか？',
  de: 'Wie kann ich Ihnen helfen?',
};
const UTILS = [
  { id: 'search', icon: 'search', label: 'Search' },
  { id: 'stores', icon: 'location_on', label: 'Stores' },
  { id: 'cart', icon: 'shopping_cart', label: 'Cart' },
  { id: 'ecosystem', icon: 'apps', label: 'Ecosystem' },
];
const CATEGORY_ICONS = { phones: 'smartphone', wireless: 'network_cell', watches: 'watch', earbuds: 'headphones', home: 'home', tablets: 'tablet', laptops: 'laptop_chromebook', glasses: 'eyeglasses', accessories: 'devices_other', offers: 'sell' };
const STORE_PATHS = { phones: 'category/phones', wireless: 'category/phones', watches: 'category/watches_trackers', earbuds: 'category/earbuds', home: 'category/connected_home', tablets: 'category/tablets', laptops: 'category/laptops', glasses: '', accessories: 'category/accessories', offers: 'collection/offers' };
const localUrl = (code, path = '') => `https://store.google.com/${path}?hl=${{ en: 'en-US' }[code]}`;
const STORE_ICONS = new Set(['search', 'location_on', 'shopping_cart', 'apps', 'chevron_right']);
const Icon = ({ name, className = '', ...props }) => STORE_ICONS.has(name) ? <StoreIcon name={name} className={className} {...props}/> : <span aria-hidden="true" className={`material-symbols-outlined ${className}`} {...props}>{name}</span>;
function Sparkle({ className = '' }) { return <svg viewBox="0 0 24 24" className={`sparkle ${className}`} aria-hidden="true"><path d="M12 1.5C10.6 8.3 8.3 10.6 1.5 12c6.8 1.4 9.1 3.7 10.5 10.5 1.4-6.8 3.7-9.1 10.5-10.5C15.7 10.6 13.4 8.3 12 1.5Z" fill="currentColor"/></svg>; }
// Rows added to an open More dropdown slide down and blur in on a new line; removed rows
// reverse it. Rows already there when the dropdown opens don't animate.
const MENU_ROW_TRANSITION = { duration: 0.5, ease: [0.22, 1, 0.36, 1] };
const menuRowStates = ({ rowHeight, rowPadding }) => ({
  hidden: { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, filter: 'blur(8px)', y: -12 },
  // An exact height (padding included): 'auto' would be measured while the padding is still 0.
  shown: { height: rowHeight, minHeight: rowHeight, paddingTop: rowPadding, paddingBottom: rowPadding, opacity: 1, filter: 'blur(0px)', y: 0, transitionEnd: { filter: 'none' } },
});
function RevealLabel({ children, animate, highlighted = false, className = '', index = 0 }) {
  return <span className={`${className} ${animate ? `reveal-label ${highlighted ? 'reveal-blue' : 'reveal-ink'}` : ''}`} style={{ '--reveal-index': index }}>{children}</span>;
}

function SmartBar({ logo, surface, annotations, code, helpLabel, storeLabels, enabled, order, flipLayout, storesLabel = true, moreOpen = false, revealDefault = false, recommendation, supportRecommendation, revision, supportRevision, phase, stage, showToast, tuning, searchTuning, searchReplayToken, searchCloseToken }) {
  const t = storeLabels ? storeEnglish : locales[code];
  const [popover, setPopover] = useState(null);
  const rowRef = useRef(null);
  const navIds = recommendation?.order || order || defaultCategoryOrder;
  const visibleIds = navIds.slice(0, tuning.bar.visibleItems);
  const hiddenIds = navIds.slice(tuning.bar.visibleItems);
  const shortcutIds = supportRecommendation?.shortcutIds || [];
  const activeIndex = stage;
  const shortcut = activeIndex < 2 ? t.shortcuts[shortcutIds[activeIndex]] : null;
  const supportLabel = helpLabel ?? (supportRecommendation ? (shortcut?.label || t.needHelp) : t.support);
  const supportIcon = helpLabel ? 'help' : supportRecommendation ? (shortcut?.icon || 'help') : null;
  const supportItem = { label: supportLabel, icon: supportIcon, sparkle: !!helpLabel || (!!supportRecommendation && !shortcut), showChevron: !!shortcut };
  const menuId = `${code}-menu`;
  const showMore = moreOpen || popover === 'more';
  const rowStates = menuRowStates(tuning.dropdown);

  useEffect(() => { setPopover(null); }, [revision]);
  useEffect(() => {
    if (!popover) return;
    const dismiss = e => { if (!rowRef.current?.contains(e.target)) setPopover(null); };
    const escape = e => { if (e.key === 'Escape') { setPopover(null); rowRef.current?.querySelector('[aria-expanded="true"]')?.focus(); } };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [popover]);
  const toggle = value => { setPopover(prev => prev === value ? null : value); };
  const openCategory = id => setPopover(`category:${id}`);
  const actionLink = (item, i) => <a className="shortcut-item" href={item.url || localUrl(code)} target="_blank" rel="noreferrer" key={i}><span className="shortcut-icon"><Icon name={item.icon} /></span><span><strong>{item.label}</strong><small>{item.description}</small></span><Icon name="arrow_outward" className="menu-arrow" /></a>;
  const categoryId = popover?.startsWith('category:') ? popover.slice(9) : null;
  const messages = { en: { empty: 'Your cart is waiting for something great.', shop: 'Explore the Google Store', find: 'Find your nearest Google Store.', visit: 'Find a store', search: 'Search Google Store', none: 'No matching categories', detail: 'Explore the latest from Google.' } }.en;

  return <section className={`locale-section locale-${code}`} lang={code} aria-label={`${t.name} navigation`}>
    <SearchMorph surface={surface} code={code} label={t.search} prompt={SEARCH_PROMPTS[code]} supportLabel={t.support} supportPrompt={SUPPORT_PROMPTS[code]} logo={logo} icon={<Icon name="search"/>} supportIcon={<AiSearchIcon/>} tuning={searchTuning} replayToken={searchReplayToken} closeToken={searchCloseToken} resetToken={revision}>
    {({ openSearch, openSupport }) =>
    <div className={`smart-bar ${recommendation ? 'personalized' : ''} phase-${phase}`} ref={rowRef}>
      <button className="brand-button" data-flip-id="brand" aria-label="Google Store home" onClick={() => { setPopover(null); showToast(messages.shop); }}>{logo}</button>
      <nav className="device-nav" aria-label={t.name}>
        {visibleIds.map((id, i) => <button key={id} data-nav-id={id} data-flip-id={`category:${id}`} onClick={() => openCategory(id)} className={`device-link ${i < 3 && recommendation ? 'recommended' : ''} ${popover === `category:${id}` ? 'is-open' : ''}`}><RevealLabel key={`${revision}-${id}`} animate={!!recommendation || revealDefault} highlighted={i < 3 && !!recommendation} index={i}>{t.categories[id]}</RevealLabel>{annotations?.[id]}</button>)}
        {hiddenIds.length > 0 && <div className="menu-anchor more-anchor" data-flip-id="more"><MoreMotionButton layoutKey={flipLayout ? 'flip' : visibleIds.join(',')} className={`more-button ${showMore ? 'is-open' : ''} ${moreOpen ? 'is-forced' : ''}`} aria-expanded={showMore} aria-controls={menuId} onClick={() => toggle('more')}><span>{t.more}</span><Icon name="expand_more" />{annotations?.more}</MoreMotionButton>
        {showMore && <div className={`popover more-menu ${moreOpen ? 'is-forced' : ''}`} id={menuId} data-flip-id="more-menu" data-flip-enter="none" data-flip-exit="lift"><AnimatePresence initial={false}>{hiddenIds.map(id =>
          <motion.button className="menu-item" key={id} onClick={() => openCategory(id)} initial={rowStates.hidden} animate={rowStates.shown} exit={rowStates.hidden} transition={MENU_ROW_TRANSITION}>{t.categories[id]}</motion.button>
        )}</AnimatePresence></div>}</div>}
      </nav>
      <span className="nav-divider" data-flip-id="divider" />
      <div className="support-anchor menu-anchor" data-flip-id="support">
        <button className={`support-button ${supportRecommendation ? 'has-recommendations' : ''} ${popover === 'support' ? 'is-open' : ''}`} aria-expanded={popover === 'support'} onClick={event => { if (shortcut) toggle('support'); else { setPopover(null); openSupport(event.currentTarget); } }} aria-label={`${supportLabel}${shortcut ? `, ${t.more}` : ''}`}>
          <SupportTicker item={supportItem} itemKey={`${supportRevision}-${activeIndex}-${!!supportRecommendation}`} duration={tuning.motion.rollDuration / tuning.motion.playbackSpeed} rollPlain={revealDefault || (!!recommendation && !supportRecommendation)} renderItem={(item, { entering }) => <>
            {item.icon && <span className="morph-icon ticker-icon"><Icon name={item.icon}/>{item.sparkle && <Sparkle className="icon-sparkle"/>}</span>}
            <RevealLabel className="support-text" animate={entering} highlighted={!!item.icon}>{item.label}</RevealLabel>
            {item.showChevron && <Icon name="chevron_right" className="support-chevron"/>}
          </>}/>
        </button>
        {popover === 'support' && <div className="popover support-menu">{shortcutIds.map((id, i) => actionLink(t.shortcuts[id], i))}<button className="help-link" onClick={event=>{openSupport(event.currentTarget);setPopover(null);}}><Icon name="help" /><span>{t.needHelp}</span></button></div>}
      </div>
      <div className="utility-nav">
        {UTILS.filter(u => enabled[u.id]).map(u => <div className={`menu-anchor utility-anchor utility-${u.id}`} data-flip-id={`utility:${u.id}`} data-flip-scale="0.6" data-flip-fill-delay="0.2" key={u.id}>
          <button className={`utility-button ${popover === u.id ? 'is-open' : ''}`} title={u.id === 'ecosystem' ? 'Google apps' : t[u.id]} aria-label={u.id === 'ecosystem' ? 'Google apps' : t[u.id]} aria-expanded={popover === u.id} onClick={event => { if (u.id === 'search') { setPopover(null); openSearch(event.currentTarget); } else toggle(u.id); }}><Icon name={u.icon} />{u.id === 'stores' && storesLabel && <span data-flip-id="stores-label">{t.stores}</span>}</button>
          {popover === u.id && <div className={`popover utility-popover ${u.id}-popover`}>
            {u.id === 'stores' && <div className="utility-card"><Icon name="location_on"/><strong>{t.stores}</strong><p>{messages.find}</p><a className="blue-link" href={localUrl(code,'magazine/locations')} target="_blank" rel="noreferrer">{messages.visit}<Icon name="arrow_outward"/></a></div>}
            {u.id === 'cart' && <div className="utility-card"><Icon name="shopping_bag"/><strong>{t.cart}</strong><p>{messages.empty}</p><a className="blue-link" href={localUrl(code)} target="_blank" rel="noreferrer">{messages.shop}<Icon name="arrow_outward"/></a></div>}
            {u.id === 'ecosystem' && <AppsLauncher/>}
          </div>}
        </div>)}
        <button className="avatar" data-flip-id="avatar" title="Bruce Cao profile" aria-label="Bruce Cao profile" onClick={() => showToast('Google Store · Smart navigation prototype')}><img src="/images/bruce-twitter.jpg" alt="" width="32" height="32"/></button>
      </div>
      {categoryId && <div className="popover category-popover"><div className="category-detail"><span className="category-detail-icon"><Icon name={CATEGORY_ICONS[categoryId]}/></span><div><strong>{t.categories[categoryId]}</strong><p>{messages.detail}</p></div><button className="close-small" aria-label="Close" onClick={()=>setPopover(null)}><Icon name="close"/></button></div><a className="blue-link" href={localUrl(code,STORE_PATHS[categoryId])} target="_blank" rel="noreferrer">{messages.shop}<Icon name="arrow_outward"/></a></div>}
    </div>
    }
    </SearchMorph>
  </section>;
}

// Approved defaults, without the prototype's browser-stored DialKit overrides,
// except type weight: 450 for the bar and its dropdowns (the prototype preset is 420).
const FONT_WEIGHT = 450;
const design = resolveDialValues(navigationControls, {});
const tuning = composeAnimationTuning(resolveDialValues(animationControls, {}), false, {
  ...design,
  typography: { ...design.typography, fontWeight: FONT_WEIGHT },
  dropdown: { ...design.dropdown, fontWeight: FONT_WEIGHT },
});
const searchTuning = resolveDialValues(searchControls, {});
const searchStyle = searchMotionStyles(searchTuning);
const DEFAULT_UTILITIES = { search: true, stores: false, cart: true, ecosystem: true };
// Wireframe mode: text, icons and the avatar all go to one gray (the logo follows in nav-bar.css).
const WIRE_GRAY = '#a0a4a9';

/**
 * The navigation bar in its resting state, at the prototype's 1280px length.
 * Content can change; design settings stay the approved ones.
 * @param {{
 *   style?: import('react').CSSProperties,
 *   locale?: 'en' | 'ja' | 'de',
 *   helpLabel?: string,
 *   categories?: string[],
 *   visibleItems?: number,
 *   utilities?: { search?: boolean, stores?: boolean, cart?: boolean, ecosystem?: boolean },
 *   divider?: boolean,
 *   length?: number,
 *   itemPadding?: number,
 *   storesLabel?: boolean,
 *   moreOpen?: boolean,
 *   fixedType?: boolean,
 *   evenGaps?: boolean,
 *   wireframe?: boolean,
 *   dividerSpacing?: { before: number, after: number },
 *   animateDivider?: boolean,
 *   animateLayout?: boolean,
 *   motionRate?: number,
 *   storeLabels?: boolean,
 *   layoutTransition?: object,
 *   recommendation?: { id: string, order: string[], shortcutIds: string[] } | null,
 *   supportStep?: number,
 *   revealDefault?: boolean,
 *   logo?: React.ReactNode,
 *   surface?: React.ReactNode,
 *   annotations?: Record<string, React.ReactNode>,
 * }} props
 * - categories: category ids in display order (defaults to the prototype's order).
 * - visibleItems: how many show before More (defaults to 5; pass categories.length to drop More).
 * - utilities: which utility buttons show. divider: the line before Support.
 * - length: bar length in px (defaults to 1280), for content that needs more room.
 * - itemPadding: horizontal padding on each side of a label (defaults to 16; the gap between labels is twice this).
 * - storesLabel: show the "Stores" text beside its icon (defaults to true).
 * - moreOpen: hold the More dropdown open (it opens over --menu-open-duration). Categories added
 *   to it while open slide in on new lines; removed ones slide out.
 * - fixedType: keep full-size type and spacing even when the bar is shorter than 1200px.
 * - evenGaps: give More the same padding as the categories (the prototype gives it 75%), so every
 *   gap between text items is equal.
 * - wireframe: fade to a gray layout study: lighter gray text and icons, an outlined gray logo and a
 *   plain gray circle for the avatar.
 * - dividerSpacing: space before and after the divider, in px (defaults to the prototype's 14 / 24).
 * - animateDivider: grow the divider in and out (and ease the space around it) instead of switching it.
 * - animateLayout: animate between states when the props above change (see FlipLayout).
 * - layoutTransition: Motion transition for things sliding to new places (defaults to FlipLayout's spring).
 * - recommendation: what to surface for this user, in the prototype's shape (getRecommendation in content.js):
 *   the category order (the first ones show outside More; the top three reveal in Gemini blue, the rest blur in)
 *   and two shortcut ids. Changing it swaps the categories the way the prototype does.
 * - supportStep: Support rolls through the recommendation's shortcuts: 0 and 1 are the two shortcuts, 2 is
 *   "Need help with anything?". Leave it out to keep plain "Support".
 * - revealDefault: when the bar returns to its original categories, they blur back in one by one (the prototype's
 *   reveal, without the blue) and Support rolls back to plain "Support", so the reset reads as its own beat.
 */
export function SmartNavBar({ locale = 'en', helpLabel, logo = <GoogleMark />, surface = null, annotations, style, categories, visibleItems, utilities, divider, length, itemPadding, storesLabel = true, moreOpen = false, fixedType = false, evenGaps = false, wireframe = false, dividerSpacing, animateDivider = false, animateLayout = false, motionRate = 1, storeLabels = false, layoutTransition, recommendation = null, supportStep, revealDefault = false }) {
  const barTuning = useMemo(() => ({
    ...tuning,
    motion: { ...tuning.motion, playbackSpeed: tuning.motion.playbackSpeed * motionRate },
    bar: {
      ...tuning.bar,
      visibleItems: visibleItems ?? tuning.bar.visibleItems,
      divider: divider ?? tuning.bar.divider,
      length: length ?? tuning.bar.length,
    },
    spacing: {
      ...tuning.spacing,
      itemPaddingX: itemPadding ?? tuning.spacing.itemPaddingX,
      dividerBefore: dividerSpacing?.before ?? tuning.spacing.dividerBefore,
      dividerAfter: dividerSpacing?.after ?? tuning.spacing.dividerAfter,
    },
    colors: wireframe ? { ...tuning.colors, text: WIRE_GRAY, icons: WIRE_GRAY, avatar: WIRE_GRAY } : tuning.colors,
  }), [motionRate, visibleItems, divider, length, itemPadding, wireframe, dividerSpacing?.before, dividerSpacing?.after]);
  const rootStyle = useMemo(() => ({ ...tuningStyles(barTuning), ...searchStyle }), [barTuning]);
  const enabled = { ...DEFAULT_UTILITIES, ...utilities };
  const supportRecommendation = recommendation && supportStep != null ? recommendation : null;
  // The prototype bumps its revision whenever the recommendation changes (applyContext and reset): every label
  // remounts and replays its reveal, open popovers close and the search/support input closes.
  const revisionRef = useRef({ id: recommendation?.id ?? null, value: 0 });
  if (revisionRef.current.id !== (recommendation?.id ?? null)) {
    revisionRef.current = { id: recommendation?.id ?? null, value: revisionRef.current.value + 1 };
  }
  const revision = revisionRef.current.value;
  const bar = <SmartBar annotations={annotations} storeLabels={storeLabels} logo={logo} surface={surface} code={locale} helpLabel={helpLabel} enabled={enabled} order={categories} flipLayout={animateLayout} storesLabel={storesLabel} moreOpen={moreOpen} revealDefault={revealDefault && !recommendation} recommendation={recommendation} supportRecommendation={supportRecommendation} revision={revision} supportRevision={supportRecommendation?.shortcutIds[supportStep] ?? 0} phase={recommendation ? 'settled' : 'idle'} stage={supportStep ?? 0} showToast={() => {}} tuning={barTuning} searchTuning={searchTuning} searchReplayToken={0} searchCloseToken={0}/>;
  const flipKey = JSON.stringify([categories, recommendation?.order, barTuning.bar.visibleItems, enabled, barTuning.bar.divider, barTuning.bar.length, barTuning.spacing.itemPaddingX, storesLabel, moreOpen]);
  const classes = ['app', 'smart-nav-bar', !barTuning.bar.divider && 'no-divider', fixedType && 'fixed-type', evenGaps && 'even-gaps', wireframe && 'wireframe', animateDivider && 'animated-divider'].filter(Boolean).join(' ');
  return <div className={classes} style={{ ...rootStyle, ...style }}>
    {animateLayout ? <FlipLayout flipKey={flipKey} transition={layoutTransition} crossfadeKey={recommendation?.id ?? 'none'}>{bar}</FlipLayout> : bar}
  </div>;
}
