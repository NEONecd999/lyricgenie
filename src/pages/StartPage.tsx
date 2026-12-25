import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import Wordmark from "@/components/Wordmark";
import { NoIndex } from "@/components/studio/Article";
import { QUOTES } from "@/components/studio/Studio";
import { appStoreCampaign, WEB_SIGNIN, WEB_SIGNUP } from "@/lib/links";
import { initMetaPixel, trackLead } from "@/lib/metaPixel";

/**
 * /start: the landing page for the Meta ads (2026-12-17). It continues the ad: same headline, the
 * hand-cut type and marker scribbles, a loop from the ad in a phone. One action, chosen by device:
 * iPhone → App Store first, everyone else → web sign-up. No site nav, noindex.
 * ?c=memos / notes / app / mumble switch to the C2 "100 voice memos", C3 "Notes app", C4 "real app" and C5 "mumble the
 * melody" ads; anything else is C1 "Finish the line". C5 (2026-12-25) was made by iloveads.app in the brand font with no
 * marker strokes, so its page has neither, and it sells Freestyle, which is iPhone only: other devices are told so.
 */

type Variant = "line" | "memos" | "notes" | "app" | "mumble";

const COPY: Record<Variant, { lead: string; punch: string; sub: string; video: string; poster: string }> = {
  line: {
    lead: "Stuck on the last line?",
    punch: "Finish it.",
    sub: "Lyric Genie is a songwriting notepad with rhymes and syllable counts as you type, a few ideas when you're stuck, and live co-writing. You stay the writer.",
    video: "/media/start/loop-line.mp4",
    poster: "/media/start/poster-line.jpg",
  },
  memos: {
    lead: "100 voice memos. Zero finished songs.",
    punch: "Finish more.",
    sub: "Keep your lyrics, voice memos and ideas in one place, write with your co-writers live, and get rhymes and syllable counts as you type.",
    video: "/media/start/loop-memos.mp4",
    poster: "/media/start/poster-memos.jpg",
  },
  notes: {
    lead: "Still writing lyrics in your Notes app?",
    punch: "Built for songs.",
    sub: "Lyric Genie keeps your lyrics, rhymes and voice memos together, with a syllable count on every line and a few ideas when you're stuck. You stay the writer.",
    video: "/media/start/loop-notes.mp4",
    poster: "/media/start/poster-notes.jpg",
  },
  app: {
    lead: "Writing lyrics?",
    punch: "Finish it.",
    sub: "Rhymes in one tap, a Word Map to find the right word, Genie when you're stuck, and Wish Workshop to swap a few words without losing the rhyme. You stay the writer.",
    video: "/media/start/loop-app.mp4",
    poster: "/media/start/poster-app.jpg",
  },
  mumble: {
    lead: "You've got the melody. The words are mumbles.",
    punch: "Get real lyrics.",
    sub: "Sing nonsense into Freestyle on iPhone and tap Refine. You get lines that fit the melody you sang, and you can change any word. You stay the writer.",
    video: "/media/start/loop-mumble.mp4",
    poster: "/media/start/poster-mumble.jpg",
  },
};

type Device = "iphone" | "android" | "desktop";

const VARIANTS = Object.keys(COPY) as Variant[];
const DEVICES: Device[] = ["iphone", "android", "desktop"];
const isPrerendering = typeof navigator !== "undefined" && navigator.userAgent.includes("ReactSnap");

/**
 * The page is prerendered once for every ad, so the saved HTML holds every ad's headline and every device's buttons.
 * This runs while the HTML is parsed and marks <html>; the start-page rules in index.css show the matching ones, so
 * nobody sees another ad's headline before the app loads. Keep its device test the same as detectDevice().
 */
const PICK_SCRIPT = `(function(){var h=document.documentElement,c=new URLSearchParams(location.search).get("c"),u=navigator.userAgent;h.setAttribute("data-start-c",${JSON.stringify(VARIANTS)}.indexOf(c)<0?"line":c);h.setAttribute("data-start-d",/iPhone|iPod|iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?"iphone":/Android/.test(u)?"android":"desktop")})()`;

function detectDevice(): Device {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch points tell them apart.
  if (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

/** Pass the ad's tracking parameters (fbclid, utm_*) through to the web app. */
function withAdParams(url: string): string {
  const here = new URLSearchParams(window.location.search);
  const out = new URL(url);
  here.forEach((v, k) => {
    if (k === "fbclid" || k.startsWith("utm_")) out.searchParams.set(k, v);
  });
  return out.toString();
}

// ─── Marker scribbles (match the ads' hand-drawn layer) ─────────────────────

function Scribble({ kind, className = "", color = "#F6ECC9", delay = 0 }: { kind: "underline" | "circle" | "arrow"; className?: string; color?: string; delay?: number }) {
  const paths = {
    underline: { vb: "0 0 200 24", d: ["M 4 16 C 50 6, 120 4, 196 10"] },
    circle: { vb: "0 0 200 64", d: ["M 8 34 C 2 12, 40 2, 100 4 C 160 6, 196 14, 194 32 C 192 52, 140 60, 96 58 C 46 56, 4 50, 6 30 C 8 16, 30 8, 58 6"] },
    arrow: { vb: "0 0 160 100", d: ["M 6 20 C 40 70, 100 90, 148 64", "M 130 46 L 150 64 L 126 82"] },
  }[kind];
  // A non-scaling stroke in a stretched box dashes in screen px, so pathLength={1} stopped the
  // reveal short in Chrome (circles came out half drawn). Measure each path's on-screen length instead.
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const measure = () => {
      const [, , vw, vh] = paths.vb.split(" ").map(Number);
      const sx = svg.clientWidth / vw;
      const sy = svg.clientHeight / vh;
      if (!sx || !sy) return;
      svg.querySelectorAll("path").forEach((el) => {
        const total = el.getTotalLength();
        let len = 0;
        let prev = el.getPointAtLength(0);
        for (let i = 1; i <= 120; i++) {
          const pt = el.getPointAtLength((total * i) / 120);
          len += Math.hypot((pt.x - prev.x) * sx, (pt.y - prev.y) * sy);
          prev = pt;
        }
        el.style.setProperty("--len", `${Math.ceil(len * 1.02 + 2)}`);
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [paths.vb]);
  return (
    <svg ref={ref} viewBox={paths.vb} preserveAspectRatio="none" aria-hidden className={`pointer-events-none absolute overflow-visible ${className}`}>
      {paths.d.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="start-draw"
          style={{ animationDelay: `${delay + i * 0.25}s` }}
        />
      ))}
    </svg>
  );
}

function Phone({ video, poster }: { video?: string; poster?: string }) {
  return (
    <div className="relative mx-auto w-[240px] rotate-[3deg] rounded-[42px] border border-white/15 bg-[#0d0a10] p-[10px] shadow-[0_40px_120px_-30px_rgba(111,80,184,0.7)] md:w-[280px]">
      <div className="overflow-hidden rounded-[32px] bg-[#19101F]">
        <video key={video} src={video} poster={poster} autoPlay muted loop playsInline preload="metadata" className="block aspect-[9/16] w-full object-cover" />
      </div>
    </div>
  );
}

// ─── The buttons, by device ─────────────────────────────────────────────────

function Actions({ device, variant, center = false }: { device: Device; variant: Variant; center?: boolean }) {
  const [signup, setSignup] = useState(WEB_SIGNUP);
  // App Store downloads are counted per ad in App Store Connect; "start_page" is a visit without an ad tag.
  const [store, setStore] = useState(appStoreCampaign("start_page"));
  useEffect(() => {
    setSignup(withAdParams(WEB_SIGNUP));
    setStore(appStoreCampaign(new URLSearchParams(window.location.search).get("utm_content") || "start_page"));
  }, []);
  const primary =
    "inline-flex items-center justify-center gap-2 rounded-full bg-[#F6ECC9] px-8 py-4 text-[17px] font-semibold text-[#6F50B8] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-all hover:bg-[#FBF2D6]";
  const align = center ? "items-center" : "items-center md:items-start";
  const appStore = (label: string, cls: string) => (
    <a href={store} onClick={() => trackLead("app_store", variant)} className={cls}>
      {label}
    </a>
  );
  const web = (label: ReactNode, cls: string) => (
    <a href={signup} onClick={() => trackLead("web_signup", variant)} className={cls}>
      {label}
    </a>
  );
  return (
    <div className={`flex flex-col gap-3 ${align}`}>
      {device === "iphone" ? (
        <>
          {appStore("Get the iPhone app", primary)}
          {web("or start free in your browser", "text-[15px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline")}
        </>
      ) : (
        <>
          {web(
            <>
              Start writing free <ArrowRight className="size-5" />
            </>,
            primary,
          )}
          {device === "desktop"
            ? appStore("Also on iPhone: get the app", "text-[15px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline")
            : <span className="text-[14px] text-white/55">Works in your phone's browser</span>}
          {variant === "mumble" && (
            <p className="max-w-sm text-[14px] leading-relaxed text-white/60">Freestyle is in the iPhone app. In your browser you can write, find rhymes, record ideas and ask Genie.</p>
          )}
        </>
      )}
      <p className={variant === "mumble" ? "mt-1 text-[14px] text-white/60" : "start-note mt-1 text-[22px] text-[#C48AE3]"}>{variant === "mumble" ? "Free to start · no card needed" : "free to start · no card needed · iPhone + desktop web"}</p>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

const POINTS = [
  { title: "Rhymes that fit", text: "Perfect and slant rhymes for the word you're on, with a syllable count on every line." },
  { title: "Ideas when you're stuck", text: "Ask Genie for a few options for one line. You pick, you edit, you stay the writer." },
  { title: "Write together, live", text: "Invite co-writers, edit the song at the same time, and keep your voice memos with the lyrics." },
];

const MUMBLE_POINTS = [
  { title: "Mumble it", text: "Open Freestyle and sing whatever sounds good. Your nonsense syllables land on the page as you go." },
  { title: "Tap Refine", text: "Add a mood or a theme if you like. The mumbles turn into words, with the same lines and the same syllables." },
  { title: "Your words stay yours", text: "Tap any line and type over it. Look up a rhyme, try another line, and keep the recording with the song." },
];

export default function StartPage() {
  const [variant, setVariant] = useState<Variant>("line");
  const [device, setDevice] = useState<Device>("desktop");
  // False in the saved HTML and on the first render, which must match it: every version is there and CSS picks one.
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    if (isPrerendering) return;
    const c = new URLSearchParams(window.location.search).get("c");
    if (c === "memos" || c === "notes" || c === "app" || c === "mumble") setVariant(c);
    setDevice(detectDevice());
    setReady(true);
  }, []);
  useEffect(() => initMetaPixel(), []);
  const copy = COPY[variant];
  const mumble = variant === "mumble";

  return (
    <div className="min-h-screen overflow-x-clip bg-[#1E1324] font-sans text-white antialiased">
      <script dangerouslySetInnerHTML={{ __html: PICK_SCRIPT }} />
      <SEO title="Start writing free | Lyric Genie" description="Lyric Genie is a songwriting app with rhymes and syllable counts as you type, ideas when you're stuck and live co-writing. Free to start, on iPhone and desktop web." />
      <NoIndex />

      <header className="container mx-auto flex items-center justify-between px-6 py-5">
        <a href="/" aria-label="Lyric Genie home" className="text-[#F6ECC9]">
          <Wordmark className="h-6 w-auto" />
        </a>
        <a href={WEB_SIGNIN} className="text-sm font-semibold text-white/65 hover:text-white">
          Sign in
        </a>
      </header>

      {/* Hero: the ad's headline and a loop from the ad */}
      <section className="relative">
        <div className="pointer-events-none absolute left-1/2 top-[-200px] h-[620px] w-[900px] -translate-x-1/2 rounded-full bg-[#6F50B8]/30 blur-3xl" />
        <div className="container relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-6 md:grid-cols-[1.15fr_1fr] md:pb-24 md:pt-12">
          <div className="text-center md:text-left">
            {(ready ? [variant] : VARIANTS).map((v) => {
              const plain = v === "mumble";
              return (
                <div key={v} data-start-for={ready ? undefined : v}>
                  <h1 className={plain ? "text-[38px] font-bold leading-[1.08] tracking-tight text-white md:text-[60px]" : "start-hand text-[52px] uppercase leading-[0.95] text-white md:text-[78px]"}>
                    {COPY[v].lead}
                    <span className="relative mt-2 block text-[#F6ECC9]">
                      <span className="relative inline-block">
                        {COPY[v].punch}
                        {!plain && <Scribble kind="underline" className="-bottom-3 left-0 h-6 w-full" delay={0.4} />}
                      </span>
                    </span>
                  </h1>
                  <p className="mx-auto mt-8 max-w-xl text-[17px] leading-relaxed text-white/75 md:mx-0">{COPY[v].sub}</p>
                  <div className="mt-9">
                    {(ready ? [device] : DEVICES).map((d) => (
                      <div key={d} data-start-on={ready ? undefined : d}>
                        <Actions device={d} variant={v} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="relative">
            <Phone video={ready ? copy.video : undefined} poster={ready ? copy.poster : undefined} />
            {ready && variant !== "app" && !mumble && (
              <>
                <p className="start-note absolute -left-2 top-10 hidden rotate-[-8deg] text-[26px] text-[#C48AE3] lg:block">rhymes as you type</p>
                <Scribble kind="arrow" className="left-4 top-20 hidden h-12 w-24 lg:block" color="#C48AE3" delay={0.8} />
              </>
            )}
          </div>
        </div>
      </section>

      {/* Three proof points */}
      <section className="border-t border-white/[0.07] py-16 md:py-20">
        <div className="container mx-auto grid max-w-6xl gap-8 px-6 md:grid-cols-3">
          {(mumble ? MUMBLE_POINTS : POINTS).map((p, i) => (
            <div key={p.title} className="rounded-[28px] border border-white/10 bg-white/[0.03] p-7">
              <h2 className="relative inline-block text-[22px] font-bold tracking-tight text-white">
                {p.title}
                {!mumble && <Scribble kind={i === 1 ? "circle" : "underline"} className={i === 1 ? "-left-4 -top-3 h-[calc(100%+24px)] w-[calc(100%+32px)]" : "-bottom-2 left-0 h-4 w-full"} color="#AB8EE2" delay={0.2 + i * 0.2} />}
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-white/70">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Real quotes from writers who use it */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto grid max-w-5xl gap-6 px-6 md:grid-cols-2">
          {QUOTES.map((q) => (
            <figure key={q.name} className="rounded-[28px] bg-[#F5EFD9] p-7 text-[#1E1324]">
              <blockquote className="text-[17px] leading-relaxed">{`“${q.text}”`}</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <img src={q.image} alt="" className="size-11 rounded-full object-cover" />
                <span>
                  <span className="block font-semibold">{q.name}</span>
                  <span className="block text-sm text-[#5D5065]">{`${q.role} · ${q.credits}`}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Ask again */}
      <section className="relative overflow-hidden border-t border-white/[0.07] py-20 md:py-28">
        <div className="pointer-events-none absolute bottom-[-300px] left-1/2 h-[600px] w-[1000px] -translate-x-1/2 rounded-full bg-[#6F50B8]/30 blur-3xl" />
        <div className="container relative z-10 mx-auto max-w-3xl px-6 text-center">
          <h2 className={mumble ? "text-[38px] font-bold leading-[1.08] tracking-tight text-white md:text-[56px]" : "start-hand text-[46px] uppercase leading-none text-white md:text-[64px]"}>
            Your next song <span className="text-[#F6ECC9]">starts here.</span>
          </h2>
          <div className="mt-9">
            <Actions device={device} variant={variant} center />
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.07] py-8">
        <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 text-sm text-white/50">
          <span>{`© ${new Date().getFullYear()} Edan Dover Inc.`}</span>
          <a href="/privacy-policy/" className="hover:text-white">Privacy</a>
          <a href="/terms/" className="hover:text-white">Terms</a>
          <a href="/support/" className="hover:text-white">Support</a>
        </div>
      </footer>
    </div>
  );
}
