import { useEffect } from "react";

/**
 * Paints the document canvas with the dark theme for as long as the calling
 * page is mounted, then restores it on unmount.
 *
 * Why this exists: the redesign is landing page by page. Painting <body> dark
 * globally would leave the pages still on the old light styling sitting on a
 * dark canvas, showing dark gutters wherever they don't paint their own
 * background (and a dark flash on overscroll). Scoping the canvas to the pages
 * that have actually been converted keeps those pages untouched.
 *
 * A counter guards against two dark pages being mounted at once during a route
 * transition — without it the outgoing page's cleanup would strip the class
 * out from under the incoming one, causing a white flash.
 *
 * Once every page is dark, move the rules in base.css onto `html` and delete
 * this hook along with its call sites.
 */

const CLASS_NAME = "sl-dark";
let mountedCount = 0;

export default function useDarkSurface() {
  useEffect(() => {
    mountedCount += 1;
    document.documentElement.classList.add(CLASS_NAME);

    return () => {
      mountedCount -= 1;
      if (mountedCount <= 0) {
        mountedCount = 0;
        document.documentElement.classList.remove(CLASS_NAME);
      }
    };
  }, []);
}
