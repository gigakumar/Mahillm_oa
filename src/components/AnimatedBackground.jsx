import React from 'react';
import './AnimatedBackground.css';

/**
 * Lightweight, zero-CPU architectural drafting grid background.
 */
export default function AnimatedBackground() {
  return (
    <div className="ambient-bg-container" aria-hidden="true">
      <div className="ambient-grid-mesh" />
      <div className="ambient-light-beam" />
    </div>
  );
}
