import { useLayoutEffect, useRef, useState } from 'react';

export function useStyleCarousel(enabled, count) {
  const rail = useRef(null);
  const current = useRef(0);
  const [activeIndex, setActiveIndex] = useState(count);

  useLayoutEffect(() => {
    if (!enabled) return;
    const element = rail.current;
    const desktop = window.matchMedia('(min-width: 768px)');
    let idle;
    let touching = false;
    let width = 0;

    function centerOffset(slide) {
      return slide.offsetLeft + (slide.offsetWidth - element.clientWidth) / 2;
    }

    function center(index) {
      element.scrollTo({ left: centerOffset(element.children[index]), behavior: 'instant' });
      setActiveIndex(index);
    }

    function nearest() {
      let nearestIndex = 0;
      let distance = Infinity;
      for (const [index, slide] of Array.from(element.children).entries()) {
        const gap = Math.abs(centerOffset(slide) - element.scrollLeft);
        if (gap < distance) { distance = gap; nearestIndex = index; }
      }
      return nearestIndex;
    }

    function settle() {
      if (desktop.matches || touching) return;
      const index = nearest();
      current.current = index % count;
      const target = count + current.current;
      if (index !== target || Math.abs(centerOffset(element.children[target]) - element.scrollLeft) > 1) center(target);
    }

    function scheduleSettle() {
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 280);
    }

    function trackScroll() {
      if (desktop.matches) return;
      setActiveIndex(nearest());
      scheduleSettle();
    }

    function resize() {
      if (desktop.matches) { width = 0; return; }
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      center(count + current.current);
    }

    function startTouch() { touching = true; }
    function endTouch() { touching = false; scheduleSettle(); }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    desktop.addEventListener('change', resize);
    element.addEventListener('scroll', trackScroll, { passive: true });
    element.addEventListener('scrollend', settle);
    element.addEventListener('touchstart', startTouch, { passive: true });
    element.addEventListener('touchend', endTouch, { passive: true });
    element.addEventListener('touchcancel', endTouch, { passive: true });
    return () => {
      window.clearTimeout(idle);
      observer.disconnect();
      desktop.removeEventListener('change', resize);
      element.removeEventListener('scroll', trackScroll);
      element.removeEventListener('scrollend', settle);
      element.removeEventListener('touchstart', startTouch);
      element.removeEventListener('touchend', endTouch);
      element.removeEventListener('touchcancel', endTouch);
    };
  }, [enabled, count]);

  return { rail, activeIndex };
}
