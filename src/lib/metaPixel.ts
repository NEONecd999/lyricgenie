// Meta Pixel for the ad landing page (/start), 2026-12-17. Loaded only on that page, not site-wide.
// PageView on load and Lead when someone taps a download/sign-up button. The sign-up itself
// (CompleteRegistration) is sent by the web app (app.lyricgenie.app, src/lib/metaPixel.ts there).
// Meta's cookies (_fbp, _fbc) are set on .lyricgenie.app, so they carry over to the web app.
// No email, name or other personal data is sent.

/** The Pixel ID from Meta Events Manager (a public identifier). Empty = no pixel. */
export const META_PIXEL_ID = "";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: Fbq };

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const isPrerendering = typeof navigator !== "undefined" && navigator.userAgent.includes("ReactSnap");

export function initMetaPixel(): void {
  if (!META_PIXEL_ID || isPrerendering || typeof window === "undefined" || window.fbq) return;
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
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
}

/** Someone tapped through to the App Store or to web sign-up. */
export function trackLead(destination: "app_store" | "web_signup", variant: string): void {
  try {
    window.fbq?.("track", "Lead", { content_name: destination, content_category: variant });
  } catch {
    // Analytics must never block the tap.
  }
}
