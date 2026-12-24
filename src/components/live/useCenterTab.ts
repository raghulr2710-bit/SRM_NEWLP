"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * Horizontal tab strip (mobile/tablet): brings the chosen tab to the centre, so the tabs on both sides show.
 * Put the ref on the scrolling element; the chosen tab is the one with aria-selected or aria-pressed.
 */
export function useCenterTab<T extends HTMLElement>(active: unknown) {
  const strip = useRef<T>(null);
  // runs after the tab change has rendered (a scroll started inside the click handler is cancelled by the re-render)
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
    if (!el || !on || el.scrollWidth <= el.clientWidth) return; // everything fits, nothing to scroll
    const a = el.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    const target = Math.max(0, Math.min(el.scrollLeft + b.left - a.left - (a.width - b.width) / 2, el.scrollWidth - el.clientWidth));
    // animate scrollLeft directly: a native smooth scroll gets cancelled by the pill layout animation
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollLeft = target;
      return;
    }
    const controls = animate(el.scrollLeft, target, { duration: 0.45, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.scrollLeft = v) });
    return () => controls.stop();
  }, [active]);
  return strip;
}
