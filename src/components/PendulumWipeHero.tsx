import * as React from "react";

export type WipeLink = { label: string; href: string };

export type PendulumWipeHeroProps = {
  height?: number | string;
  brand?: string;
  city?: string;
  links?: WipeLink[];
  /** Violet-face headlines (e.g. artists or venues). Use \n for line break. */
  violetHeadlines?: string[];
  /** White-face headlines (e.g. artists). Use \n for line break. */
  whiteHeadlines?: string[];
  tagline?: string;
  ctaLabel?: string;
  ctaHref?: string;
  ticketCount?: number;
  onTickets?: () => void;
  onSearch?: () => void;
  autoplay?: boolean;
  className?: string;
};

const VIOLET = "#5B3FD9";
const WHITE = "#FFFFFF";

const DEFAULT_LINKS: WipeLink[] = [
  { label: "Destacados", href: "#destacados" },
  { label: "Cartelera", href: "#cartelera" },
  { label: "Salas locales", href: "#salas" },
  { label: "Publica tu fecha", href: "#organizadores" },
];

const DEFAULT_VIOLET_HEADLINES = [
  "VALENTINA\nMORA",
  "CUARTETO\nDEL SUR",
  "CAMILA\nREYES",
];

const DEFAULT_WHITE_HEADLINES = [
  "LOS\nBRUMAS",
  "NICOLÁS\nVEGA",
  "TRÍO\nBIOBÍO",
];

// #region physics
export type Swing = { a1: number; w1: number; a2: number; w2: number };

export const SWING = {
  g: 4.6,
  l1: 1,
  l2: 0.08,
  m1: 1.5,
  m2: 1,
  c1: 0.2,
  c2: 3,
  hand: 70,
  lagMax: 1.05,
  stop: 900,
  dt: 1 / 240,
};

export function swingAcc(s: Swing, torque: number): [number, number] {
  const { g, l1, l2, m1, m2, c1, c2 } = SWING;
  const d = s.a1 - s.a2;
  const den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
  const acc1 =
    (-g * (2 * m1 + m2) * Math.sin(s.a1) -
      m2 * g * Math.sin(s.a1 - 2 * s.a2) -
      2 *
        Math.sin(d) *
        m2 *
        (s.w2 * s.w2 * l2 + s.w1 * s.w1 * l1 * Math.cos(d))) /
    (l1 * den);
  const acc2 =
    (2 *
      Math.sin(d) *
      (s.w1 * s.w1 * l1 * (m1 + m2) +
        g * (m1 + m2) * Math.cos(s.a1) +
        s.w2 * s.w2 * l2 * m2 * Math.cos(d))) /
    (l2 * den);
  return [acc1 - c1 * s.w1 + torque, acc2 - c2 * (s.w2 - s.w1)];
}

export function charmAcc(s: Swing, acc1: number): number {
  const { g, l1, l2, c2 } = SWING;
  const ax = l1 * (acc1 * Math.cos(s.a1) - s.w1 * s.w1 * Math.sin(s.a1));
  const ay = l1 * (acc1 * Math.sin(s.a1) + s.w1 * s.w1 * Math.cos(s.a1));
  return -((g + ay) * Math.sin(s.a2) + ax * Math.cos(s.a2)) / l2 - c2 * (s.w2 - s.w1);
}

export function stepSwing(s: Swing, torque: number, dragTo: number | null): void {
  const dt = SWING.dt;
  let acc1: number;
  let acc2: number;
  if (dragTo === null) {
    [acc1, acc2] = swingAcc(s, torque);
  } else {
    acc1 = SWING.hand * (dragTo - s.a1) - 2 * Math.sqrt(SWING.hand) * s.w1;
    acc2 = charmAcc(s, acc1);
  }
  const lag = s.a2 - s.a1;
  const over = Math.abs(lag) - SWING.lagMax;
  if (over > 0)
    acc2 -= Math.sign(lag) * (SWING.stop * over + 14 * Math.abs(s.w2 - s.w1));
  s.w1 += acc1 * dt;
  s.w2 += acc2 * dt;
  const lim = 1.25;
  if (s.a1 > lim && s.w1 > 0) s.w1 *= 0.9;
  if (s.a1 < -lim && s.w1 < 0) s.w1 *= 0.9;
  s.a1 += s.w1 * dt;
  s.a2 += s.w2 * dt;
}

export function amplitudeOf(s: Swing): number {
  const w0sq = SWING.g / (SWING.l1 + SWING.l2);
  const e = (s.w1 * s.w1) / (2 * w0sq) + (1 - Math.cos(s.a1));
  return Math.acos(Math.max(-1, 1 - e));
}

export function pumpTorque(s: Swing, target: number): number {
  const err = target - amplitudeOf(s);
  const k = Math.max(-0.7, Math.min(0.9, 9 * err));
  return (k * s.w1) / (Math.abs(s.w1) + 0.25);
}
// #endregion physics

// #region wipe
export type Pt = [number, number];

export function angleFrom(p: Pt, x: Pt): number {
  return Math.atan2(x[0] - p[0], x[1] - p[1]);
}

export function rightOfLine(p: Pt, a: number, w: number, h: number): Pt[] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const f = (q: Pt) => (q[0] - p[0]) * c - (q[1] - p[1]) * s;
  const box: Pt[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const out: Pt[] = [];
  for (let i = 0; i < 4; i++) {
    const A = box[i];
    const B = box[(i + 1) % 4];
    const fa = f(A);
    const fb = f(B);
    if (fa >= 0) out.push(A);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
    }
  }
  return out;
}

export function spanOf(
  p: Pt,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): [number, number] {
  const as = [
    angleFrom(p, [x0, y0]),
    angleFrom(p, [x1, y0]),
    angleFrom(p, [x1, y1]),
    angleFrom(p, [x0, y1]),
  ];
  return [Math.min(...as), Math.max(...as)];
}

export function hiddenSide(a: number, span: [number, number]): "L" | "R" | null {
  if (a < span[0]) return "L";
  if (a > span[1]) return "R";
  return null;
}
// #endregion wipe

const css = `
.pwh-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;--pwh-g:clamp(18px,3.4cqw,48px);font-family:"Inter",ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.pwh-face{position:absolute;inset:0;overflow:hidden}
.pwh-wash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 80% at 50% -12%,rgba(255,255,255,.12),rgba(255,255,255,0) 62%),radial-gradient(90% 60% at 50% 115%,rgba(15,23,42,.08),rgba(15,23,42,0) 70%)}
.pwh-bar{position:absolute;left:var(--pwh-g);right:var(--pwh-g);top:clamp(16px,2.6cqw,32px);height:44px;display:flex;align-items:center;justify-content:space-between}
.pwh-brand-wrap{display:inline-flex;align-items:center;gap:14px}
.pwh-logo{display:inline-flex;align-items:center;gap:10px;font-family:"Outfit",sans-serif;font-size:20px;line-height:1;letter-spacing:-.02em;font-weight:600;text-decoration:none;color:inherit;white-space:nowrap}
.pwh-mark{width:16px;height:16px;border-radius:4px;display:inline-block;flex:none}
.pwh-city{font-size:13px;font-weight:500;opacity:.78;padding-left:14px;border-left:1px solid currentColor;white-space:nowrap}
.pwh-links{position:absolute;left:50%;top:0;height:44px;transform:translateX(-50%);display:flex;align-items:center;gap:28px;margin:0;padding:0;list-style:none}
.pwh-links a{color:inherit;text-decoration:none;font-size:13.5px;font-weight:500;line-height:1;white-space:nowrap;background:linear-gradient(currentColor,currentColor) 0 100%/0 1.5px no-repeat;padding:4px 0;transition:background-size .28s}
.pwh-links a:hover,.pwh-links a:focus-visible{background-size:100% 1.5px}
.pwh-tools{display:flex;align-items:center;gap:8px}
.pwh-tool{appearance:none;border:1px solid color-mix(in srgb,currentColor 25%,transparent);background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;line-height:1;height:38px;padding:0 13px;border-radius:10px;display:inline-flex;align-items:center;gap:8px;cursor:pointer;white-space:nowrap;transition:background-color .2s,border-color .2s}
.pwh-tool:hover{background:color-mix(in srgb,currentColor 10%,transparent);border-color:currentColor}
.pwh-tool svg{width:15px;height:15px;flex:none}
.pwh-count{min-width:20px;height:20px;padding:0 6px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-variant-numeric:tabular-nums;box-sizing:border-box}
.pwh-menu{display:none}
.pwh-kicker{position:absolute;left:var(--pwh-g);right:var(--pwh-g);top:23%;text-align:center;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;opacity:.8;pointer-events:none;user-select:none}
.pwh-head{position:absolute;left:var(--pwh-g);right:var(--pwh-g);top:46%;transform:translateY(-50%);margin:0;text-align:center;white-space:pre-line;font-family:"Outfit",ui-sans-serif,sans-serif;font-weight:700;line-height:.92;letter-spacing:-.03em;pointer-events:none;user-select:none;-webkit-user-select:none}
.pwh-line{display:block}
.pwh-foot{position:absolute;left:var(--pwh-g);right:var(--pwh-g);bottom:clamp(22px,3.6cqw,44px);display:flex;flex-direction:column;align-items:center;gap:16px}
.pwh-tagline{margin:0;font-size:14.5px;line-height:1.45;text-align:center;opacity:.82;max-width:38em}
.pwh-cta{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 26px;border-radius:12px;font-size:14px;font-weight:600;line-height:1;text-decoration:none;white-space:nowrap;transition:transform .25s cubic-bezier(.2,.9,.25,1)}
.pwh-cta:hover{transform:translateY(-2px)}
.pwh-cta svg{width:16px;height:16px;transition:transform .25s}
.pwh-cta:hover svg{transform:translateX(3px)}
.pwh-shade{position:absolute;left:0;top:0;width:68px;transform-origin:0 0;pointer-events:none;background:linear-gradient(to left,rgba(46,29,122,.20),rgba(46,29,122,.05) 42%,rgba(46,29,122,0))}
.pwh-rope{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:visible}
.pwh-charmbox{position:absolute;left:0;top:0;z-index:5;filter:drop-shadow(8px 12px 10px rgba(46,29,122,.28)) drop-shadow(2px 3px 2px rgba(15,23,42,.18))}
.pwh-charm{position:relative;display:block;padding:0;margin:0;border:0;background:transparent;cursor:grab;touch-action:none;transform-origin:50% 6%;-webkit-tap-highlight-color:transparent}
.pwh-charm:active{cursor:grabbing}
.pwh-root a:focus-visible,.pwh-root button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.pwh-sheet{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;padding:var(--pwh-g);box-sizing:border-box;transform:translateY(-102%);transition:transform .5s cubic-bezier(.2,.9,.25,1),visibility 0s .5s;visibility:hidden}
.pwh-sheet[data-open=true]{transform:translateY(0);visibility:visible;transition:transform .5s cubic-bezier(.2,.9,.25,1)}
.pwh-sheet-top{height:44px;display:flex;align-items:center;justify-content:space-between}
.pwh-sheet ul{list-style:none;margin:auto 0;padding:0;display:flex;flex-direction:column;gap:8px}
.pwh-sheet ul a{color:inherit;text-decoration:none;font-family:"Outfit",sans-serif;font-weight:700;font-size:clamp(32px,9cqw,56px);line-height:1.08}
.pwh-in{animation:pwh-rise .85s cubic-bezier(.2,.9,.25,1) both}
@keyframes pwh-rise{from{opacity:0;transform:translateY(32%)}to{opacity:1;transform:none}}
.pwh-fade{animation:pwh-fade .75s ease both}
@keyframes pwh-fade{from{opacity:0}to{opacity:1}}
@container (max-width:920px){.pwh-links,.pwh-tool-label,.pwh-city{display:none}.pwh-menu{display:inline-flex}}
@container (max-width:520px){.pwh-tool{padding:0 10px;height:36px}.pwh-kicker{top:19%;font-size:10.5px;letter-spacing:.14em}.pwh-head{top:44%}.pwh-tagline{font-size:13px;max-width:28ch}.pwh-cta{height:44px;padding:0 20px;font-size:13.5px}}
@media (prefers-reduced-motion:reduce){.pwh-in,.pwh-fade{animation:none}.pwh-sheet,.pwh-sheet[data-open=true],.pwh-cta,.pwh-cta svg,.pwh-links a{transition:none}}
`;

type Fit = { q: number[]; a: number[]; w: number; h: number };

function splitLines(s: string) {
  return s.split("\n");
}

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);
const TicketIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V8z" />
    <path d="M10 8v10" strokeDasharray="2 2" />
  </svg>
);
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <path d="M4 8h16M4 16h16" />
  </svg>
);
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Bespoke geometric VIP Stage-Pass / Ticket Charm for Violet (replaces the fashion hanger) */
function VioletPassCharm() {
  return (
    <svg
      viewBox="0 0 120 150"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      {/* Top metallic ring */}
      <circle cx="60" cy="12" r="7.5" stroke="#CBD5E1" strokeWidth="3.5" fill="none" />
      <rect x="55" y="18" width="10" height="10" rx="3" fill="#94A3B8" />
      {/* Pass body */}
      <rect
        x="18"
        y="26"
        width="84"
        height="112"
        rx="14"
        fill="#FFFFFF"
        stroke="#2E1D7A"
        strokeWidth="2.5"
      />
      {/* Top violet header stripe */}
      <rect x="20" y="28" width="80" height="24" rx="11" fill="#5B3FD9" />
      <rect x="20" y="40" width="80" height="12" fill="#5B3FD9" />
      <rect x="48" y="37" width="24" height="5" rx="2.5" fill="#FFFFFF" opacity="0.92" />
      {/* Geometric V emblem */}
      <path
        d="M42 66L60 104L78 66H68.5L60 85L51.5 66H42Z"
        fill="#5B3FD9"
      />
      {/* Perforation line */}
      <line
        x1="24"
        y1="116"
        x2="96"
        y2="116"
        stroke="#C4B5FD"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      {/* Mini barcode bars */}
      <rect x="30" y="123" width="4" height="8" fill="#2E1D7A" />
      <rect x="37" y="123" width="2" height="8" fill="#2E1D7A" />
      <rect x="42" y="123" width="6" height="8" fill="#2E1D7A" />
      <rect x="52" y="123" width="3" height="8" fill="#2E1D7A" />
      <rect x="59" y="123" width="5" height="8" fill="#2E1D7A" />
      <rect x="68" y="123" width="2" height="8" fill="#2E1D7A" />
      <rect x="74" y="123" width="6" height="8" fill="#2E1D7A" />
      <rect x="84" y="123" width="5" height="8" fill="#5B3FD9" />
    </svg>
  );
}

export function PendulumWipeHero({
  height = "min(760px, 92svh)",
  brand = "Violet",
  city = "Concepción",
  links = DEFAULT_LINKS,
  violetHeadlines = DEFAULT_VIOLET_HEADLINES,
  whiteHeadlines = DEFAULT_WHITE_HEADLINES,
  tagline = "Entradas locales con foco en cada artista. Arrastra el pase o explora la cartelera de Concepción.",
  ctaLabel = "Ver cartelera de Concepción",
  ctaHref = "#cartelera",
  ticketCount = 0,
  onTickets,
  onSearch,
  autoplay = true,
  className,
}: PendulumWipeHeroProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const faceRRef = React.useRef<HTMLDivElement>(null);
  const shadeRef = React.useRef<HTMLDivElement>(null);
  const ropeRef = React.useRef<SVGLineElement>(null);
  const ropeShRef = React.useRef<SVGLineElement>(null);
  const ropeHiRef = React.useRef<SVGLineElement>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const charmRef = React.useRef<HTMLButtonElement>(null);
  const menuBtnRef = React.useRef<HTMLButtonElement>(null);
  const sheetRef = React.useRef<HTMLDivElement>(null);

  const [faces, setFaces] = React.useState({ L: 0, R: 0 });
  const [fit, setFit] = React.useState<Fit | null>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [menu, setMenu] = React.useState(false);

  const live = React.useRef({
    s: { a1: -0.48, w1: 0, a2: -0.48, w2: 0 } as Swing,
    faces: { L: 0, R: 0 },
    armed: { L: false, R: false },
    w: 0,
    h: 0,
    fit: null as Fit | null,
    drag: null as null | {
      id: number;
      to: number;
      hist: [number, number][];
      moved: number;
      x0: number;
      y0: number;
    },
    lastUser: -1e9,
    t0: 0,
    reduced: false,
    autoplay,
    nq: violetHeadlines.length,
    na: whiteHeadlines.length,
    hover: null as null | [number, number, number],
  });
  live.current.autoplay = autoplay;
  live.current.nq = violetHeadlines.length;
  live.current.na = whiteHeadlines.length;

  const geo = React.useCallback((w: number, h: number, reduced: boolean) => {
    const base = Math.max(0.72 * h, Math.min(1.9 * h, 1.25 * w));
    const g = Math.max(18, Math.min(48, w * 0.034));
    const px = reduced ? g * 0.5 : w / 2;
    const py = Math.min(0.68 * h - base, -(w / 2) / Math.tan(0.72));
    const L = 0.68 * h - py;
    const charmSize = Math.max(58, Math.min(96, h * 0.11, w * 0.16));
    return { L, p: [px, py] as Pt, charm: charmSize };
  }, []);

  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      const g = Math.max(18, Math.min(48, w * 0.034));
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = '700 100px "Outfit", ui-sans-serif, sans-serif';
      const avail = w - 2 * g - 16;
      const sizeOf = (t: string) => {
        const ls = splitLines(t);
        let widest = 0;
        for (const l of ls) widest = Math.max(widest, ctx.measureText(l).width);
        const s = Math.max(
          32,
          Math.min(
            (avail / Math.max(1, widest)) * 100,
            w * 0.12,
            (h * 0.3) / (ls.length * 0.92)
          )
        );
        return { s, w: (widest * s) / 100, h: ls.length * 0.94 * s };
      };
      const q = violetHeadlines.map(sizeOf);
      const a = whiteHeadlines.map(sizeOf);
      const all = q.concat(a);
      const out: Fit = {
        q: q.map((x) => x.s),
        a: a.map((x) => x.s),
        w: Math.max(...all.map((x) => x.w)),
        h: Math.max(...all.map((x) => x.h)),
      };
      if (!alive) return;
      live.current.fit = out;
      live.current.w = w;
      live.current.h = h;
      setFit(out);
      setSize({ w, h });
    };
    measure();
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts) {
      Promise.all([
        fonts.load('700 100px "Outfit"'),
        fonts.load('600 16px "Inter"'),
      ])
        .then(measure)
        .catch(() => {});
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [violetHeadlines, whiteHeadlines]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const st = live.current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    st.reduced = mq.matches;
    const onMq = () => {
      st.reduced = mq.matches;
    };
    mq.addEventListener("change", onMq);

    let raf = 0;
    let last = performance.now();
    st.t0 = last;
    let acc = 0;
    let visible = true;
    const io = new IntersectionObserver((es) => {
      visible = es[0] ? es[0].isIntersecting : true;
    });
    io.observe(el);

    if (st.reduced) {
      st.s.a1 = 0;
      st.s.a2 = 0;
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtw = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = st.w;
      const h = st.h;
      const f = st.fit;
      if (!w || !h || !f || !visible) return;
      const { L, p, charm: cs } = geo(w, h, st.reduced);
      const s = st.s;
      const t = (now - st.t0) / 1000;

      const cx = w / 2;
      const cy = h * 0.46;
      const zone = spanOf(
        p,
        cx - f.w / 2,
        cy - f.h / 2,
        cx + f.w / 2,
        cy + f.h / 2
      );
      const copyAmp = Math.max(-zone[0], zone[1]) + 0.06;
      const idle = now - st.lastUser > 3200 && !st.drag;
      let torque = 0;
      if (!st.reduced && !st.drag && st.autoplay && idle && t > 1.4)
        torque = pumpTorque(s, Math.min(1.05, copyAmp + 0.03));

      acc += dtw;
      let steps = 0;
      while (acc >= SWING.dt && steps < 40) {
        stepSwing(s, torque, st.drag ? st.drag.to : null);
        acc -= SWING.dt;
        steps++;
      }
      if (steps >= 40) acc = 0;

      const a = s.a1;
      const hid = hiddenSide(a, zone);
      let changed = false;
      if (hid === "L") {
        if (st.armed.L) {
          st.faces = { L: (st.faces.L + 1) % st.na, R: st.faces.R };
          st.armed.L = false;
          changed = true;
        }
      } else st.armed.L = true;
      if (hid === "R") {
        if (st.armed.R) {
          st.faces = { L: st.faces.L, R: (st.faces.R + 1) % st.nq };
          st.armed.R = false;
          changed = true;
        }
      } else st.armed.R = true;
      if (changed) setFaces({ ...st.faces });

      const drop = st.reduced ? 1 : dropIn(t);
      const rl = L * drop;
      const rx = p[0] + rl * Math.sin(a);
      const ry = p[1] + rl * Math.cos(a);
      const poly = rightOfLine(p, a, w, h);
      const fr = faceRRef.current;
      if (fr) {
        fr.style.clipPath = poly.length
          ? "polygon(" +
            poly
              .map((q) => q[0].toFixed(2) + "px " + q[1].toFixed(2) + "px")
              .join(",") +
            ")"
          : "polygon(0 0,0 0,0 0)";
      }
      const sh = shadeRef.current;
      if (sh) {
        sh.style.height = (L + h * 2).toFixed(0) + "px";
        sh.style.transform =
          "translate(" +
          p[0].toFixed(2) +
          "px," +
          p[1].toFixed(2) +
          "px) rotate(" +
          (-a).toFixed(5) +
          "rad) translateX(-100%)";
      }
      const rope = ropeRef.current;
      const ropeSh = ropeShRef.current;
      const ropeHi = ropeHiRef.current;
      if (rope && ropeSh && ropeHi) {
        const hx = -0.7 * Math.cos(a);
        const hy = 0.7 * Math.sin(a);
        for (const [ln, dx, dy] of [
          [rope, 0, 0],
          [ropeSh, 6, 10],
          [ropeHi, hx, hy],
        ] as [SVGLineElement, number, number][]) {
          ln.setAttribute("x1", (p[0] + dx).toFixed(2));
          ln.setAttribute("y1", (p[1] + dy).toFixed(2));
          ln.setAttribute("x2", (rx + dx).toFixed(2));
          ln.setAttribute("y2", (ry + dy).toFixed(2));
        }
      }
      const box = boxRef.current;
      const ch = charmRef.current;
      if (box && ch) {
        box.style.transform =
          "translate(" +
          (rx - cs / 2).toFixed(2) +
          "px," +
          (ry - cs * 0.06).toFixed(2) +
          "px)";
        ch.style.transform = "rotate(" + (-s.a2).toFixed(5) + "rad)";
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, [geo]);

  React.useEffect(() => {
    if (!menu) return;
    const first = sheetRef.current?.querySelector("a");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = rootRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const kick = (dir: number, amount: number) => {
    const st = live.current;
    st.s.w1 += dir * amount;
    st.lastUser = performance.now();
  };
  const tugDir = () => {
    const s = live.current.s;
    return s.w1 !== 0 ? Math.sign(s.w1) : -Math.sign(s.a1 || 1);
  };

  const onCharmDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current;
    if (!st.w) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { p } = geo(st.w, st.h, st.reduced);
    const q = local(e);
    const a = angleFrom(p, q);
    st.drag = {
      id: e.pointerId,
      to: a,
      hist: [[performance.now(), a]],
      moved: 0,
      x0: q[0],
      y0: q[1],
    };
    st.lastUser = performance.now();
  };
  const onCharmMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current;
    const d = st.drag;
    if (!d || d.id !== e.pointerId) return;
    const { p } = geo(st.w, st.h, st.reduced);
    const q = local(e);
    const a = Math.max(-1.2, Math.min(1.2, angleFrom(p, q)));
    d.to = a;
    d.moved = Math.max(d.moved, Math.hypot(q[0] - d.x0, q[1] - d.y0));
    const now = performance.now();
    d.hist.push([now, a]);
    while (d.hist.length > 2 && now - d.hist[0][0] > 90) d.hist.shift();
    st.lastUser = now;
  };
  const onCharmUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = live.current;
    const d = st.drag;
    if (!d || d.id !== e.pointerId) return;
    st.drag = null;
    st.lastUser = performance.now();
    if (d.moved < 6) {
      kick(tugDir(), 0.75);
      return;
    }
    const h0 = d.hist[0];
    const h1 = d.hist[d.hist.length - 1];
    const dt = (h1[0] - h0[0]) / 1000;
    if (dt > 0.008)
      st.s.w1 = Math.max(-3.2, Math.min(3.2, (h1[1] - h0[1]) / dt));
  };

  const onRootMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = live.current;
    if (st.drag || e.pointerType !== "mouse" || !st.w) return;
    const { L, p } = geo(st.w, st.h, st.reduced);
    const q = local(e);
    const prev = st.hover;
    const now = performance.now();
    st.hover = [q[0], q[1], now];
    if (!prev || now - prev[2] > 80) return;
    const a = st.s.a1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const along = (q[0] - p[0]) * s + (q[1] - p[1]) * c;
    const across = (q[0] - p[0]) * c - (q[1] - p[1]) * s;
    if (along < 0 || along > L * 1.08 || Math.abs(across) > 26) return;
    const mv = (q[0] - prev[0]) * c - (q[1] - prev[1]) * s;
    st.s.w1 += Math.max(-0.12, Math.min(0.12, (mv / L) * 1.6));
    st.lastUser = now;
  };

  const onCharmKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      kick(e.key === "ArrowLeft" ? -1 : 1, 0.6);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      kick(tugDir(), 0.75);
    }
  };

  const { charm: charmSize } = geo(size.w || 1440, size.h || 760, false);

  const renderFace = (side: "L" | "R") => {
    const isWhite = side === "L";
    const bg = isWhite ? WHITE : VIOLET;
    const fg = isWhite ? VIOLET : WHITE;
    const bodyText = isWhite ? "#0F172A" : WHITE;
    const list = isWhite ? whiteHeadlines : violetHeadlines;
    const idx = faces[side] % list.length;
    const fs = fit ? (isWhite ? fit.a : fit.q)[idx] : 0;
    const tab = isWhite ? -1 : undefined;
    return (
      <div
        ref={isWhite ? undefined : faceRRef}
        className="pwh-face"
        aria-hidden={isWhite ? true : undefined}
        style={{ background: bg, color: bodyText, zIndex: isWhite ? 0 : 2 }}
      >
        <div className="pwh-wash" />
        <header className="pwh-bar pwh-fade">
          <div className="pwh-brand-wrap">
            <a className="pwh-logo" href="#inicio" tabIndex={tab}>
              <span className="pwh-mark" style={{ background: fg }} />
              {brand}
            </a>
            <span className="pwh-city">{city}</span>
          </div>
          <nav aria-label="Navegación principal">
            <ul className="pwh-links">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} tabIndex={tab}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="pwh-tools">
            <button
              type="button"
              className="pwh-tool"
              tabIndex={tab}
              onClick={onSearch}
              aria-label="Buscar artista"
            >
              <SearchIcon />
              <span className="pwh-tool-label">Buscar</span>
            </button>
            <button
              type="button"
              className="pwh-tool"
              tabIndex={tab}
              onClick={onTickets}
              aria-label={`Mis entradas, ${ticketCount}`}
            >
              <TicketIcon />
              <span className="pwh-tool-label">Entradas</span>
              <span className="pwh-count" style={{ background: fg, color: bg }}>
                {ticketCount}
              </span>
            </button>
            <button
              ref={isWhite ? undefined : menuBtnRef}
              type="button"
              className="pwh-tool pwh-menu"
              tabIndex={tab}
              aria-expanded={menu}
              aria-label="Menú"
              onClick={() => setMenu(true)}
            >
              <MenuIcon />
            </button>
          </div>
        </header>

        <p className="pwh-kicker" style={{ color: fg }}>
          En vivo en {city} · Temporada Diciembre
        </p>

        <h1
          className="pwh-head"
          style={{
            color: fg,
            fontSize: fs ? fs.toFixed(2) + "px" : "10cqw",
            visibility: fit ? "visible" : "hidden",
          }}
        >
          {splitLines(list[idx]).map((l, i) => (
            <span
              key={i}
              className="pwh-line pwh-in"
              style={{ animationDelay: (0.45 + i * 0.08).toFixed(2) + "s" }}
            >
              {l}
            </span>
          ))}
        </h1>

        <div className="pwh-foot pwh-fade">
          <p className="pwh-tagline">{tagline}</p>
          <a
            className="pwh-cta"
            href={ctaHref}
            tabIndex={tab}
            style={{ background: fg, color: bg }}
          >
            {ctaLabel}
            <ArrowIcon />
          </a>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={"pwh-root" + (className ? " " + className : "")}
      onPointerMove={onRootMove}
      style={{
        height,
        width: "100%",
        background: WHITE,
        color: VIOLET,
      }}
    >
      <style>{css}</style>
      {renderFace("L")}
      <div ref={shadeRef} className="pwh-shade" style={{ zIndex: 1 }} />
      {renderFace("R")}
      <svg className="pwh-rope" aria-hidden="true">
        <line
          ref={ropeShRef}
          stroke="rgba(46,29,122,.16)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <line
          ref={ropeRef}
          stroke="#94A3B8"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <line
          ref={ropeHiRef}
          stroke="rgba(255,255,255,.55)"
          strokeWidth={0.8}
          strokeLinecap="round"
        />
      </svg>
      <div
        ref={boxRef}
        className="pwh-charmbox"
        style={{ width: charmSize, height: charmSize * 1.25 }}
      >
        <button
          ref={charmRef}
          type="button"
          className="pwh-charm"
          aria-label="Arrastra el pase de Violet para descubrir artistas en Concepción"
          onPointerDown={onCharmDown}
          onPointerMove={onCharmMove}
          onPointerUp={onCharmUp}
          onPointerCancel={onCharmUp}
          onKeyDown={onCharmKey}
          style={{ width: charmSize, height: charmSize * 1.25 }}
        >
          <VioletPassCharm />
        </button>
      </div>

      {/* Mobile menu sheet */}
      <div
        ref={sheetRef}
        className="pwh-sheet"
        data-open={menu}
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        style={{ background: VIOLET, color: WHITE }}
      >
        <div className="pwh-sheet-top">
          <span className="pwh-logo">
            <span className="pwh-mark" style={{ background: WHITE }} />
            {brand}
          </span>
          <button
            type="button"
            className="pwh-tool"
            aria-label="Cerrar menú"
            tabIndex={menu ? undefined : -1}
            onClick={() => {
              setMenu(false);
              menuBtnRef.current?.focus();
            }}
          >
            <CloseIcon />
          </button>
        </div>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                tabIndex={menu ? undefined : -1}
                onClick={() => setMenu(false)}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          className="pwh-cta"
          href={ctaHref}
          tabIndex={menu ? undefined : -1}
          onClick={() => setMenu(false)}
          style={{ background: WHITE, color: VIOLET, alignSelf: "flex-start" }}
        >
          {ctaLabel}
          <ArrowIcon />
        </a>
      </div>

      <p
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          margin: 0,
        }}
        aria-live="polite"
      >
        {splitLines(violetHeadlines[faces.R % violetHeadlines.length]).join(" ") +
          " " +
          splitLines(whiteHeadlines[faces.L % whiteHeadlines.length]).join(" ")}
      </p>
    </div>
  );
}

function dropIn(t: number) {
  const u = Math.max(0, t - 0.15);
  if (u <= 0) return 0.55;
  const k = 1 - Math.exp(-5.2 * u) * Math.cos(7.5 * u);
  return 0.55 + 0.45 * Math.min(1.04, k);
}

export default PendulumWipeHero;
