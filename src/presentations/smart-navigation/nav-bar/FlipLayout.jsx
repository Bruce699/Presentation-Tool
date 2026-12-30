import React, { createRef } from 'react';
import { animate } from 'motion';

// Bar state changes play in one second: a spring with a little overshoot for movement,
// softer tweens for blur and opacity that finish inside the same second.
export const LAYOUT_SPRING = { type: 'spring', duration: 1, bounce: 0.2 };
const BLUR_IN = { duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] };
const BLUR_OUT = { duration: 0.5, ease: [0.4, 0, 1, 1] };
// Dropdowns close the way they open: a quick fade with a slight lift.
const MENU_CLOSE = { duration: 0.3, ease: [0.22, 1, 0.36, 1] };
// When the recommended categories change, the bar does exactly what the prototype does (measured from it): the
// old labels are gone at once, the new ones reveal themselves in place (their own CSS animation), More glides
// to its new spot with MoreMotionButton's motion, and the divider and Support simply take their new places.
const PROTOTYPE_MORE_SHIFT = { duration: 0.3, ease: [0.5, 0, 0, 1] };
const BLUR = 'blur(10px)';
const SHARP = 'blur(0px)';

// Rendered size over layout size: covers the stage's scale transform and any CSS zoom.
function scaleOf(element) {
  const width = element.offsetWidth;
  const scale = width ? element.getBoundingClientRect().width / width : 1;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

/** Positions of every [data-flip-id] element, in the bar's own (unscaled) pixels. */
function measure(bar) {
  const scale = scaleOf(bar);
  const origin = bar.getBoundingClientRect();
  const items = new Map();
  for (const el of bar.querySelectorAll('[data-flip-id]')) {
    if (el.closest('.flip-ghost')) continue;
    const rect = el.getBoundingClientRect();
    items.set(el.dataset.flipId, {
      el,
      x: (rect.left - origin.left) / scale,
      y: (rect.top - origin.top) / scale,
      w: rect.width / scale,
      h: rect.height / scale,
    });
  }
  return items;
}

const centerOf = item => ({ x: item.x + item.w / 2, y: item.y + item.h / 2 });

// Text styles a removed element inherited from where it sat, so its ghost looks the same.
const TEXT_STYLES = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'font-variation-settings', 'font-optical-sizing'];
const textStyleOf = el => {
  const computed = getComputedStyle(el);
  return TEXT_STYLES.map(name => `${name}:${computed.getPropertyValue(name)};`).join('');
};

/**
 * Animates the smart bar between states whenever `flipKey` changes.
 * Kept elements slide to their new place, new ones blur in, removed ones blur out.
 * Categories moving into More travel into it; categories leaving More grow out of it.
 *
 * Per-element options (data attributes):
 * - data-flip-scale: how small it is as it blurs in or out (default 0.9).
 * - data-flip-enter="none": its entrance is animated elsewhere (CSS).
 * - data-flip-exit="lift": leave like a closing dropdown instead of blurring out.
 * - data-flip-fill-delay: when it leaves, others wait this many seconds (until it's nearly
 *   gone) before sliding into its space.
 *
 * The `transition` prop replaces the spring for elements sliding to a new place. When `crossfadeKey` changes,
 * the bar follows the prototype's recommendation swap instead (see PROTOTYPE_MORE_SHIFT).
 */
export class FlipLayout extends React.Component {
  root = createRef();
  controls = [];
  ghosts = [];
  generation = 0;

  bar() {
    return this.root.current?.querySelector('.smart-bar');
  }

  getSnapshotBeforeUpdate(previousProps) {
    if (previousProps.flipKey === this.props.flipKey) return null;
    const bar = this.bar();
    if (!bar) return null;
    // Measured mid-animation if interrupted, so the next move starts where things are.
    const items = measure(bar);
    for (const item of items.values()) {
      item.clone = item.el.cloneNode(true);
      item.text = textStyleOf(item.el);
      item.inline = getComputedStyle(item.el).display.startsWith('inline');
    }
    return items;
  }

  componentDidUpdate(previousProps, previousState, before) {
    if (!before) return;
    const bar = this.bar();
    if (!bar) return;
    this.stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const after = measure(bar);
    const moreBefore = before.get('more');
    const moreAfter = after.get('more');
    const isCategory = id => id.startsWith('category:');
    const swap = previousProps.crossfadeKey !== this.props.crossfadeKey;
    let fillDelay = 0;
    for (const [id, was] of before) {
      if (!after.has(id)) fillDelay = Math.max(fillDelay, Number(was.el.dataset.flipFillDelay) || 0);
    }

    for (const [id, now] of after) {
      const was = before.get(id);
      // A recommendation swap: categories reveal themselves in place, and an explicit transition keeps the divider and Support with More.
      if (swap && id !== 'more' && !(this.props.transition && (id === 'divider' || id === 'support'))) continue;
      if (was) {
        const dx = was.x - now.x;
        const dy = was.y - now.y;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          // Put it back where it was before the browser paints (Motion starts on the next frame),
          // and hold it there through any delay, so it never flashes at its new spot.
          now.el.style.transform = `translateX(${dx}px) translateY(${dy}px)`;
          const slide = this.props.transition ?? (swap ? PROTOTYPE_MORE_SHIFT : LAYOUT_SPRING);
          this.run(now.el, { x: [dx, 0], y: [dy, 0] }, { ...slide, delay: fillDelay });
        }
        continue;
      }
      // Entering. Elements marked data-flip-enter="none" animate themselves (in CSS).
      if (now.el.dataset.flipEnter === 'none') continue;
      // A category coming out of More starts from where More was.
      const source = isCategory(id) && moreBefore ? centerOf(moreBefore) : centerOf(now);
      const target = centerOf(now);
      const from = Number(now.el.dataset.flipScale) || 0.9;
      // Start hidden at its starting point before the browser paints, as above.
      now.el.style.transform = `translateX(${source.x - target.x}px) translateY(${source.y - target.y}px) scale(${from})`;
      now.el.style.opacity = '0';
      this.run(now.el, { x: [source.x - target.x, 0], y: [source.y - target.y, 0], scale: [from, 1] }, LAYOUT_SPRING);
      this.run(now.el, { opacity: [0, 1], filter: [BLUR, SHARP] }, BLUR_IN);
    }

    for (const [id, was] of before) {
      if (after.has(id)) continue;
      // A recommendation swap removes the old categories at once.
      if (swap && isCategory(id)) continue;
      // Leaving. Keep a copy on screen while it animates out; a category folds into More.
      const ghost = was.clone;
      ghost.classList.add('flip-ghost');
      ghost.removeAttribute('data-flip-id');
      ghost.setAttribute('aria-hidden', 'true');
      // Inline text loses its line box once detached, so centre it; blocks keep their own layout.
      const centred = was.inline ? 'display:flex;align-items:center;justify-content:center;white-space:nowrap;' : '';
      ghost.style.cssText = `${was.text}position:absolute;left:${was.x}px;top:${was.y}px;width:${was.w}px;height:${was.h}px;margin:0;${centred}pointer-events:none;`;
      bar.appendChild(ghost);
      this.ghosts.push(ghost);
      if (was.el.dataset.flipExit === 'lift') {
        this.run(ghost, { opacity: [1, 0], y: [0, -5] }, MENU_CLOSE, () => ghost.remove());
        continue;
      }
      const start = centerOf(was);
      const intoMore = isCategory(id) && moreAfter;
      const end = intoMore ? centerOf(moreAfter) : start;
      const to = intoMore ? 0.6 : Number(was.el.dataset.flipScale) || 0.9;
      this.run(ghost, { x: [0, end.x - start.x], y: [0, end.y - start.y], scale: [1, to] }, LAYOUT_SPRING);
      this.run(ghost, { opacity: [1, 0], filter: [SHARP, BLUR] }, BLUR_OUT, () => ghost.remove());
    }
  }

  componentWillUnmount() {
    this.stop();
  }

  run(el, keyframes, options, onDone) {
    const generation = this.generation;
    const control = animate(el, keyframes, options);
    const entry = { control, el, transforms: 'x' in keyframes || 'scale' in keyframes, finished: false };
    this.controls.push(entry);
    // Motion writes final values just after resolving, so tidy up a frame later.
    control.then(() => requestAnimationFrame(() => {
      if (generation !== this.generation) return;
      entry.finished = true;
      onDone?.();
      // Leave no inline styles behind once settled.
      if ('x' in keyframes || 'scale' in keyframes) el.style.removeProperty('transform');
      if ('opacity' in keyframes) el.style.removeProperty('opacity');
      if ('filter' in keyframes) el.style.removeProperty('filter');
    }));
  }

  stop() {
    this.generation += 1;
    for (const { control, el, transforms, finished } of this.controls) {
      // Finished ones already cleaned up after themselves; resetting them would only write transform: none back.
      if (finished) continue;
      control.stop();
      // Motion keeps x/y/scale per element; zero them so an interrupted scale can't resurface.
      if (transforms) animate(el, { x: 0, y: 0, scale: 1 }, { duration: 0 });
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
      el.style.removeProperty('filter');
    }
    this.controls = [];
    for (const ghost of this.ghosts) ghost.remove();
    this.ghosts = [];
  }

  render() {
    return <div ref={this.root} style={{ display: 'contents' }}>{this.props.children}</div>;
  }
}
