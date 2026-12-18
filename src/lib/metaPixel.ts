// Meta Pixel for the ad landing page (/start), 2026-12-17. Loaded only on that page, not site-wide.
// PageView on load and Lead when someone taps a download/sign-up button. The sign-up itself
// (CompleteRegistration) is sent by the web app (app.lyricgenie.app, src/lib/metaPixel.ts there).
// Meta's cookies (_fbp, _fbc) are set on .lyricgenie.app, so they carry over to the web app.
// No email, name or other personal data is sent.

/** The Pixel ID from Meta Events Manager (a public identifier). Empty = no pixel. */
export const META_PIXEL_ID = "1918751555654795";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: Fbq };

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const isPrerendering = typeof navigator !== "undefined" && navigator.userAgent.includes("ReactSnap");

let started = false;

export function initMetaPixel(): void {
  if (!META_PIXEL_ID || isPrerendering || typeof window === "undefined" || started) return;
  started = true;
  // index.html already loads the site-wide pixel (1351416842863695, since 2025-12) and sends its
  // PageView. Reuse that fbq if it's there; otherwise load Meta's script ourselves.
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as Fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  window.fbq!("init", META_PIXEL_ID);
  // trackSingle: this pixel only, so the site-wide one doesn't count a second PageView.
  window.fbq!("trackSingle", META_PIXEL_ID, "PageView");
}

/** Someone tapped through to the App Store or to web sign-up. */
export function trackLead(destination: "app_store" | "web_signup", variant: string): void {
  try {
    window.fbq?.("trackSingle", META_PIXEL_ID, "Lead", { content_name: destination, content_category: variant });
  } catch {
    // Analytics must never block the tap.
  }
}
