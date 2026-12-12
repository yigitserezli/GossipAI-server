"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/**
 * Gives the public pages a soft, gliding scroll: wheel and trackpad input
 * eases to a stop instead of stepping, and in-page links glide to their
 * section. Touch keeps the platform's own momentum, and visitors who ask
 * for reduced motion keep native scrolling.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      // Sections carry their own scroll-margin for the sticky header.
      anchors: true,
      stopInertiaOnNavigate: true,
    });

    return () => lenis.destroy();
  }, []);

  return null;
}
