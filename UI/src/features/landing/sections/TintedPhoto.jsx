import React, { useState } from 'react';

export default function TintedPhoto({ className, label, alt, ...image }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <figure className={`photo-card ${className}`} data-revealed={revealed || undefined}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') setRevealed(false); }}>
      <button className="photo-button" type="button" aria-label={`${label} · ${alt}`} aria-pressed={revealed}
        onClick={() => setRevealed(!revealed)}>
        <img {...image} alt={alt} />
      </button>
    </figure>
  );
}
