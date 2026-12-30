import React, { useEffect, useState } from 'react';
import './support-ticker.css';

/** Retain one outgoing item while the next rolls into the same clipped slot. */
export function SupportTicker({ item, itemKey, duration = 500, renderItem, rollPlain = false }) {
  const rollMs = Number.isFinite(duration) ? Math.max(0, duration) : 500;
  const [frame, setFrame] = useState(() => ({
    itemKey, item, previous: null, serial: 0, entering: false,
  }));

  // Derive the snapshot before commit so a new button label never flashes the old row.
  if (frame.itemKey !== itemKey) {
    // The prototype only rolls rows with an icon; rollPlain also rolls plain "Support" back in.
    const entering = Boolean(item.icon) || rollPlain;
    setFrame({
      itemKey,
      item,
      previous: entering && rollMs > 0 ? frame.item : null,
      serial: frame.serial + 1,
      entering,
    });
  }

  useEffect(() => {
    if (!frame.previous) return;
    const serial = frame.serial;
    const timer = setTimeout(() => {
      setFrame(current => current.serial === serial ? { ...current, previous: null } : current);
    }, rollMs);
    return () => clearTimeout(timer);
  }, [frame.serial, frame.previous, rollMs]);

  return <span className="support-ticker" style={{ '--dn-roll-duration': `${rollMs}ms` }}>
    {frame.previous && <span key={`${frame.serial}-out`} className="support-ticker-row is-exiting" aria-hidden="true">
      {renderItem(frame.previous, { entering: false, exiting: true })}
    </span>}
    <span key={`${frame.serial}-in`} className={`support-ticker-row${frame.entering ? ' is-entering' : ''}`}>
      {renderItem(frame.item, { entering: frame.entering, exiting: false })}
    </span>
  </span>;
}
