"use client";

import { useEffect } from "react";

/**
 * Marks a visitor who has already seen the intro in this tab, before the
 * loader is painted, so it plays once per visit rather than on every page.
 */
const SEEN_SCRIPT = `try{var k="gai-intro-seen";if(sessionStorage.getItem(k)){document.documentElement.dataset.gaiSeen="1"}else{sessionStorage.setItem(k,"1")}}catch(e){}`;

/**
 * The opening beat: the Gossip AI mark types for a moment, then lifts away
 * and the page comes in behind it. It is pure CSS and removes itself, so the
 * page never waits on JavaScript, and reduced motion skips it.
 */
export function IntroLoader() {
  // A client-side visit to "/" never runs the inline script, so remember the
  // intro here too, once it has finished playing.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem("gai-intro-seen", "1");
      } catch {
        // Storage can be unavailable; the intro then plays on each visit.
      }
      document.documentElement.dataset.gaiSeen = "1";
    }, 4500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN_SCRIPT }} />
      <div aria-hidden="true" className="gai-loader">
        <svg viewBox="160 240 704 600" className="gai-loader-mark">
          <defs>
            <linearGradient id="gai-loader-fill" x1="0" y1="270" x2="0" y2="805" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#B57BFF" />
              <stop offset="1" stopColor="#7F19E6" />
            </linearGradient>
          </defs>
          <g fill="url(#gai-loader-fill)">
            <rect x="190" y="270" width="644" height="440" rx="220" />
            <path d="M300,640 C290,720 255,770 205,805 C300,800 380,765 430,700 Z" />
          </g>
          <circle className="gai-loader-dot" cx="372" cy="490" r="44" fill="#FFFFFF" />
          <circle className="gai-loader-dot" cx="512" cy="490" r="44" fill="#FFFFFF" />
          <path
            className="gai-loader-spark"
            fill="#FFFFFF"
            d="M660,398 C674.72,475.28 674.72,475.28 752,490 C674.72,504.72 674.72,504.72 660,582 C645.28,504.72 645.28,504.72 568,490 C645.28,475.28 645.28,475.28 660,398Z"
          />
        </svg>
      </div>
    </>
  );
}
