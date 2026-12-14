import React, { useEffect, useRef, useState } from 'react';

export default function BackToTop({ label }) {
  const [visible, setVisible] = useState(false);
  const top = useRef(null);

  useEffect(() => {
    const check = () => setVisible(window.scrollY > 72);
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('pageshow', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('pageshow', check);
    };
  }, []);

  function goToTop() {
    top.current.focus({ preventScroll: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <>
      <div className="page-top" ref={top} tabIndex={-1} />
      {visible && <button type="button" className="back-to-top" aria-label={label} title={label} onClick={goToTop}>
        <span aria-hidden="true">↑</span>
      </button>}
    </>
  );
}
