import React, { createRef } from 'react';

// Rendered size over layout size: covers CSS zoom and the presentation stage's scale transform.
function cssZoom(element) {
  const width = element.offsetWidth;
  const zoom = width ? element.getBoundingClientRect().width / width : 1;
  return Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
}

/** Move only More's position, leaving its text and dropdown outside reveal effects. */
export class MoreMotionButton extends React.Component {
  buttonRef = createRef();
  animation = null;
  motionPreference = null;

  componentDidMount() {
    this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.motionPreference.addEventListener('change', this.onMotionPreferenceChange);
  }

  onMotionPreferenceChange = event => {
    if (event.matches) this.cancelAnimation();
  };

  cancelAnimation = () => {
    const animation = this.animation;
    this.animation = null;
    animation?.cancel();
  };

  getSnapshotBeforeUpdate(previousProps) {
    if (previousProps.layoutKey === this.props.layoutKey) return null;
    // This includes an interrupted animation's current visible position.
    return this.buttonRef.current?.getBoundingClientRect() ?? null;
  }

  componentDidUpdate(previousProps, previousState, previousRect) {
    if (!previousRect) return;
    const button = this.buttonRef.current;
    this.cancelAnimation();
    if (!button || this.motionPreference?.matches || !button.animate) return;

    const target = button.getBoundingClientRect();
    const zoom = cssZoom(button);
    const x = (previousRect.left - target.left) / zoom;
    const y = (previousRect.top - target.top) / zoom;
    if (Math.abs(x) < 0.1 && Math.abs(y) < 0.1) return;

    const animation = button.animate([
      { transform: `translate(${x}px, ${y}px)` },
      { transform: 'translate(0px, 0px)' },
    ], {
      duration: 300,
      easing: 'cubic-bezier(0.5, 0, 0, 1)',
      fill: 'both',
    });
    this.animation = animation;
    animation.onfinish = () => {
      if (this.animation === animation) this.cancelAnimation();
    };
  }

  componentWillUnmount() {
    this.cancelAnimation();
    this.motionPreference?.removeEventListener('change', this.onMotionPreferenceChange);
  }

  render() {
    const { layoutKey, ...buttonProps } = this.props;
    return <button {...buttonProps} ref={this.buttonRef}/>;
  }
}
