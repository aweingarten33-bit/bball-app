/* CourtCoach — shell.js
 * The navigation + motion layer (React + Framer Motion + htm, from /vendor).
 *
 *   Hub (Home)  — circular hub with 8 icons on a ring. Tap an icon: the ring
 *                 turns it to the top and the centre morphs to its live preview.
 *                 Drag around the hub: it rotates, a red arc follows the finger,
 *                 release snaps to the nearest icon (momentum). Tap the centre
 *                 (or the selected icon) to open it.
 *   Frame       — opening a screen grows the ring past the screen edges: its top
 *                 and bottom arcs become the frame of the opened page. Back
 *                 collapses it into the hub. Swipe left/right moves between
 *                 Evaluator ↔ Court ↔ Practice ↔ Ask Coach.
 *   Drawer      — swipe up from the dock: the hub shrinks away and the team +
 *                 every drill fan in along a curved arc. Drag along the arc
 *                 (inertia + snap), A–Z scrubber on the right edge, swipe down
 *                 (or back) to close.
 *   Dock        — Evaluator · Home · Practice · Ask Coach, with the drawer handle.
 *
 * It calls app.js's own functions (go, openCard, startDrill, openTimer,
 * showSheet, shareCode …) and reads its state (S, timer). No app logic lives
 * here. Only transform + opacity are animated; every animation is
 * interruptible — a new tap redirects motion from wherever it is. */
(function () {
  "use strict";
  const { createElement, useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } = React;
  const html = htm.bind(createElement);
  const { motion, AnimatePresence, MotionConfig, useMotionValue, useTransform, useSpring, animate, useMotionValueEvent } = Motion;

  /* ---------- constants ---------- */
  const PAGE_ORDER = ["evaluator", "home", "practice", "coach"];
  const PAGE_TITLE = { evaluator: "AI Position Evaluator", home: "Court", practice: "Practice", coach: "Ask Coach" };
  // The ring holds actions only — the four pages live on the dock.
  const ITEMS = [
    { id: "start", label: "Start practice", icon: "stopwatch" },
    { id: "warmup", label: "Warm-up", icon: "whistle" },
    { id: "drive", label: "Drive Briefing", icon: "headphones" },
    { id: "brief", label: "The Brief", icon: "chat" },
    { id: "team", label: "Team · Backup", icon: "share" },
  ];
  const STEP = 360 / ITEMS.length;
  const DOCK = [
    { id: "evaluator", label: "AI Position Evaluator", icon: "target" },
    { id: "hub", label: "Home", icon: "home" },
    { id: "practice", label: "Practice", icon: "whistle" },
    { id: "coach", label: "Ask Coach", icon: "chat" },
  ];
  const LETTERS = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const ICONS = {
    court: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/><path d="M8.5 4v2.5a3.5 3.5 0 0 0 7 0V4"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".9"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
    whistle: '<circle cx="14.5" cy="13.5" r="5"/><path d="M3 8.5h11.5M3 8.5v4h6.6"/><circle cx="14.5" cy="13.5" r="1.3"/>',
    stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5"/>',
    chat: '<path d="M4 5h16v11H10l-4.5 3.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    wrench: '<path d="M15 3.5a5 5 0 0 0-4.6 6.9L3.8 17 7 20.2l6.6-6.6A5 5 0 0 0 20.5 9l-3.1 3.1-3.2-1-1-3.2z"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevD: '<path d="M5 9l7 7 7-7"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17M6.2 5.8c2.8 3.2 2.8 9.2 0 12.4M17.8 5.8c-2.8 3.2-2.8 9.2 0 12.4"/>',
    shoot: '<path d="M4 19c2.5-9 9-13 14.5-11.5"/><circle cx="18.5" cy="6.5" r="2.2"/><path d="M3 19h5"/>',
    layup: '<path d="M5 19L15 9"/><path d="M10 7.5h7.5V15"/><path d="M3 21h7"/>',
    pass: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>',
    dribble: '<circle cx="12" cy="6.5" r="3.8"/><path d="M12 12.5v1.5M12 16.5v1.5M6 21h12"/>',
    all: '<circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="7" r="2.2"/><circle cx="7" cy="17" r="2.2"/><circle cx="17" cy="17" r="2.2"/>',
    kids: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  };
  const STATION_ICON = { Shooting: "shoot", "Lay-ups": "layup", Passing: "pass", Dribbling: "dribble", Game: "ball" };

  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const buzz = (ms = 5) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const rad = (d) => (d * Math.PI) / 180;
  const ptTop = (r, deg) => [r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))]; // clockwise from 12 o'clock
  const arcD = (r, a0, a1) => {
    const [x0, y0] = ptTop(r, a0), [x1, y1] = ptTop(r, a1);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const ticksD = (r1, r2, n, keep = () => true) => {
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = (360 / n) * i;
      if (!keep(i, a)) continue;
      const [x1, y1] = ptTop(r1, a), [x2, y2] = ptTop(r2, a);
      d += `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
    }
    return d;
  };
  const idxOf = (rot) => ((Math.round(-rot / STEP) % ITEMS.length) + ITEMS.length) % ITEMS.length;
  const firstLetter = (name) => { const c = String(name).trim().charAt(0).toUpperCase(); return c >= "A" && c <= "Z" ? c : "#"; };
  const overlayOpen = () => !!document.querySelector(".overlay:not(.hidden), .sheet:not(.hidden)");
  const rubber = (x, lim = 140) => lim * (1 - 1 / (x / lim + 1));
  const fmtT = (sec) => (typeof fmt === "function" ? fmt(Math.ceil(sec)) : "00:00");
  const clockStr = (ms) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  function Icon({ name, className }) {
    return html`<svg className=${className} viewBox="0 0 24 24" dangerouslySetInnerHTML=${{ __html: ICONS[name] || "" }}></svg>`;
  }

  /* A button with the house press response: scale .94, spring back, red glow pulse. */
  function Press({ className = "", onClick, children, style, label, pulseStyle, ...rest }) {
    const [k, setK] = useState(0);
    return html`<${motion.button} type="button" data-m="1" className=${className} style=${style} aria-label=${label}
        whileTap=${{ scale: 0.94 }} transition=${{ type: "spring", stiffness: 700, damping: 22 }}
        onTap=${() => setK((n) => n + 1)} onClick=${onClick} ...${rest}>
      ${children}
      ${k ? html`<${motion.span} key=${k} className="pulse" style=${pulseStyle}
          initial=${{ opacity: 0.95 }} animate=${{ opacity: 0 }} transition=${{ duration: 0.42, ease: "easeOut" }} />` : null}
    </${motion.button}>`;
  }

  /* Numbers roll to their new value. */
  function Num({ v, pad = 0 }) {
    const mv = useMotionValue(0);
    const sp = useSpring(mv, { stiffness: 220, damping: 30 });
    const txt = useTransform(sp, (x) => String(Math.max(0, Math.round(x))).padStart(pad, "0"));
    useEffect(() => { mv.set(v); }, [v]);
    return html`<${motion.span}>${txt}</${motion.span}>`;
  }

  /* ---------- stage geometry ---------- */
  function useStage() {
    const get = () => ({ W: Math.min(window.innerWidth, 480), H: window.innerHeight });
    const [s, set] = useState(get);
    useEffect(() => {
      const f = () => set(get());
      window.addEventListener("resize", f);
      return () => window.removeEventListener("resize", f);
    }, []);
    return s;
  }
  function geo(W, H) {
    const dockH = 96, headH = 84;
    const avail = H - dockH - headH;
    const cx = W / 2, cy = Math.round(headH + avail / 2);
    const r = Math.round(Math.min(W * 0.33, avail * 0.3, 150));
    const ri = r + 32;
    const fTop = 14, fBot = H - dockH + 4;
    const Rf = Math.max((fBot - fTop) / 2, W / 2 + 30);
    const fcy = (fTop + fBot) / 2;
    const Ra = Math.max(H * 0.62, 440);
    const acy = Math.round(H * 0.47);
    const acx = W - 84 - Ra;
    const anchor = Math.round(Ra * 0.62); // arc length from the first item down to the focus (screen middle)
    return { W, H, cx, cy, r, ri, Rf, fcy, Ra, acx, acy, s0: 60, dockH, anchor };
  }

  /* ---------- live data for the hub centre ---------- */
  // app.js stores a court spot as {x, y} after "Place everyone", but defaultCourtPos() gives [x, y].
  function courtXY(k) {
    const c = k.court;
    if (Array.isArray(c)) return { x: +c[0] || 50, y: +c[1] || 50 };
    if (c && isFinite(c.x) && isFinite(c.y)) return { x: c.x, y: c.y };
    return { x: 50, y: 50 };
  }
  function CourtMini() {
    const ros = S.roster;
    return html`<svg className="mini" viewBox="0 0 100 86">
      <rect x="1" y="1" width="98" height="84" fill="none" stroke="rgba(214,230,255,.45)" strokeWidth=".8"/>
      <rect x="38" y="1" width="24" height="22" fill="none" stroke="rgba(214,230,255,.35)" strokeWidth=".8"/>
      <path d="M38 23 A12 12 0 0 0 62 23 M12 1 L12 12 A40 30 0 0 0 88 12 L88 1" fill="none" stroke="rgba(214,230,255,.35)" strokeWidth=".8"/>
      <circle cx="50" cy="7" r="2.6" fill="none" className="acc-s" strokeWidth=".9"/>
      ${ros.map((k, i) => { const c = courtXY(k); return html`<${motion.circle} key=${k.id} cx=${c.x} cy=${c.y * 0.86} r="3.4"
          style=${{ fill: k.placement ? "var(--red)" : "#d6e6ff" }} initial=${{ scale: 0, opacity: 0 }} animate=${{ scale: 1, opacity: 1 }}
          transition=${{ delay: 0.08 + i * 0.025, type: "spring", stiffness: 500, damping: 26 }} />`; })}
    </svg>`;
  }
  const rowV = { hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } } };
  const Row = ({ className, children }) => html`<${motion.div} className=${className} variants=${rowV}>${children}</${motion.div}>`;


  function BottomDock({ screen, onNav }) {
    const isTeam = screen === "home" || screen === "evaluator";
    const tabs = [
      { id: "hub", label: "Home", icon: "home", on: screen === "hub" },
      { id: "practice", label: "Practice", icon: "whistle", on: screen === "practice" },
      { id: "home", label: "Team", icon: "kids", on: isTeam },
      { id: "coach", label: "Coach", icon: "chat", on: screen === "coach" },
    ];
    return html`<nav className=${"cc-dock" + (screen === "hub" ? " dark" : "")} aria-label="Main navigation">
      ${tabs.map((t) => html`<button key=${t.id} type="button" className=${"cc-dock-btn" + (t.on ? " on" : "")} onClick=${() => onNav(t.id)}>
        <${Icon} name=${t.icon} className="cc-dock-ico" />
        <span>${t.label}</span>
      </button>`)}
    </nav>`;
  }

  /* ======================================================================
     HUB
     ====================================================================== */
  /* Seeded starfield (same sky every time). */
  function Stars({ W, H }) {
    const dots = useMemo(() => {
      let x = 9301;
      const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
      const out = [];
      for (let i = 0; i < 170; i++) {
        const big = rnd() > 0.93;
        out.push({ x: rnd() * W, y: rnd() * H, r: big ? 1.1 + rnd() * 0.9 : 0.35 + rnd() * 0.6,
          o: big ? 0.85 : 0.25 + rnd() * 0.5, c: rnd() > 0.85 ? "#ffe2a8" : rnd() > 0.7 ? "#bcd4ff" : "#ffffff", tw: big && rnd() > 0.4 });
      }
      return out;
    }, [W, H]);
    return html`<svg className="sky-stars" width=${W} height=${H} aria-hidden="true">
      ${dots.map((d, i) => html`<circle key=${i} cx=${d.x} cy=${d.y} r=${d.r} fill=${d.c} opacity=${d.o} className=${d.tw ? "tw" : ""}
        style=${d.tw ? { animationDelay: (i % 7) * 0.6 + "s" } : null} />`)}
    </svg>`;
  }

  /* The team as a constellation on the half court (Stellarium). */
  function CourtSky({ W, h, onKid }) {
    const cw = Math.min(W - 40, (h - 40) * 1.06), ch = cw / 1.06;
    const ox = (W - cw) / 2, oy = 18;
    const X = (v) => ox + (v / 100) * cw, Y = (v) => oy + (v / 100) * ch;
    const kids = S.roster.map((k, i) => ({ k, c: courtXY(k) }));
    // constellation line: the placed team, 1 → 5, then the rest by angle
    const order = kids.slice().sort((a, b) => {
      const pa = a.k.placement ? a.k.placement.tryFirst : 9, pb = b.k.placement ? b.k.placement.tryFirst : 9;
      return pa - pb || Math.atan2(a.c.y - 8, a.c.x - 50) - Math.atan2(b.c.y - 8, b.c.x - 50);
    });
    const line = order.map((o) => X(o.c.x) + "," + Y(o.c.y)).join(" ");
    const name = (S.teamName || "CourtCoach").toUpperCase().split("").join(" ");
    return html`<svg className="sky-court" width=${W} height=${h}>
      <g className="sky-lines">
        <rect x=${X(1)} y=${Y(1)} width=${cw * 0.98} height=${ch * 0.97} rx="6" />
        <rect x=${X(38)} y=${Y(1)} width=${cw * 0.24} height=${ch * 0.27} />
        <path d=${`M ${X(38)} ${Y(28)} A ${cw * 0.12} ${cw * 0.12} 0 0 0 ${X(62)} ${Y(28)}`} />
        <path d=${`M ${X(10)} ${Y(1)} L ${X(10)} ${Y(14)} A ${cw * 0.42} ${ch * 0.42} 0 0 0 ${X(90)} ${Y(14)} L ${X(90)} ${Y(1)}`} />
        <circle cx=${X(50)} cy=${Y(8)} r="5" className="sky-rim" />
      </g>
      <text x=${W / 2} y=${Y(62)} className="sky-team">${name}</text>
      ${kids.map(({ k, c }) => html`<g key=${k.id} className="sky-star" transform=${`translate(${X(c.x)} ${Y(c.y)})`}
          onClick=${() => onKid(k.id)} role="button" aria-label=${"#" + k.number + " " + k.name}>
        <circle r="16" className="hit" />
        <circle r=${k.placement ? 3.4 : 2.6} className="core" />
        <text x="7" y="-7" className="sky-name">${k.name}</text>
      </g>`)}
    </svg>`;
  }

  /* A glass basketball: a see-through orange sphere with glowing seams,
   * turning slowly. Drag to spin it; it slows down on its own. Canvas 2D,
   * drawn only while the home screen is showing. */
  function Ball({ size, onTap, active }) {
    const ref = useRef(null);
    const st = useRef({ yaw: 0.6, pitch: -0.3, roll: 0, vy: (Math.PI * 2) / 40, vp: 0, drag: null, moved: false });
    useEffect(() => {
      const cv = ref.current, ctx = cv.getContext("2d");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = size * dpr; cv.height = size * dpr; ctx.scale(dpr, dpr);
      const R = size * 0.36, c = size / 2;
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      // seam curves on a unit sphere
      const seams = [];
      const ring = (f) => { const pts = []; for (let i = 0; i <= 96; i++) pts.push(f((i / 96) * Math.PI * 2)); seams.push(pts); };
      ring((t) => [Math.cos(t), 0, Math.sin(t)]);            // equator
      ring((t) => [0, Math.cos(t), Math.sin(t)]);            // meridian
      for (const sgn of [1, -1]) ring((t) => {               // the two curved side seams
        const x = sgn * (0.62 + 0.26 * Math.cos(2 * t)), y = Math.cos(t), z = Math.sin(t);
        const n = Math.hypot(x, y, z); return [x / n, y / n, z / n];
      });
      let raf = 0;
      const rot = ([x, y, z], yaw, pitch, roll) => {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const cr = Math.cos(roll), sr = Math.sin(roll);
        return [x1 * cr - y2 * sr, x1 * sr + y2 * cr, z2];
      };
      // calm: about one turn every 40 seconds, with a slow tilt and sway
      const SPIN = (Math.PI * 2) / 40;
      let last = performance.now(), t = 0;
      const frame = (now) => {
        const S0 = st.current;
        const dt = Math.min(0.05, ((now || performance.now()) - last) / 1000); last = now || performance.now();
        if (!S0.drag && !reduce) {
          t += dt;
          S0.yaw += S0.vy * dt; S0.pitch += S0.vp * dt;
          S0.vy += (SPIN - S0.vy) * Math.min(1, dt * 0.9); S0.vp *= Math.pow(0.05, dt);
          const aim = -0.3 + 0.22 * Math.sin(t * 0.23);
          S0.pitch += (aim - S0.pitch) * Math.min(1, dt * 0.6);
          S0.roll = 0.28 * Math.sin(t * 0.17);
        }
        ctx.clearRect(0, 0, size, size);
        // glow
        const gl = ctx.createRadialGradient(c, c, R * 0.6, c, c, Math.min(R * 1.6, c));
        gl.addColorStop(0, "rgba(255,120,40,.20)"); gl.addColorStop(1, "rgba(255,120,40,0)");
        ctx.fillStyle = gl; ctx.fillRect(0, 0, size, size);
        // glass body
        const body = ctx.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.1, c, c, R);
        body.addColorStop(0, "rgba(255,170,90,.55)"); body.addColorStop(0.55, "rgba(230,95,25,.42)"); body.addColorStop(1, "rgba(120,30,10,.55)");
        ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(255,190,140,.55)"; ctx.stroke();
        // seams: back side faint, front side bright
        for (const pass of [0, 1]) {
          for (const pts of seams) {
            ctx.beginPath(); let pen = false;
            for (const q of pts) {
              const [x, y, z] = rot(q, S0.yaw, S0.pitch, S0.roll);
              const front = z > 0;
              if (front !== (pass === 1)) { pen = false; continue; }
              const px = c + x * R, py = c + y * R;
              if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
            }
            ctx.lineWidth = pass ? 2.2 : 1.2;
            ctx.strokeStyle = pass ? "rgba(30,10,4,.85)" : "rgba(60,20,8,.35)";
            ctx.stroke();
          }
        }
        // glass highlight
        const hl = ctx.createRadialGradient(c - R * 0.42, c - R * 0.48, 1, c - R * 0.42, c - R * 0.48, R * 0.5);
        hl.addColorStop(0, "rgba(255,255,255,.5)"); hl.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fillStyle = hl; ctx.fill();
        if (active && !reduce) raf = requestAnimationFrame(frame);
      };
      frame(performance.now());
      return () => cancelAnimationFrame(raf);
    }, [size, active]);
    const down = (e) => { const S0 = st.current; S0.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; S0.moved = false; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} };
    const move = (e) => {
      const S0 = st.current; if (!S0.drag) return;
      const dx = e.clientX - S0.drag.x, dy = e.clientY - S0.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) S0.moved = true;
      S0.yaw += dx * 0.012; S0.pitch -= dy * 0.012;
      S0.vy = dx * 0.012 * 60; S0.vp = -dy * 0.012 * 30;
      S0.drag.x = e.clientX; S0.drag.y = e.clientY;
    };
    const up = () => { st.current.drag = null; };
    return html`<canvas ref=${ref} className="ball" style=${{ width: size, height: size }} aria-label="CourtCoach basketball"
      onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${() => { st.current.drag = null; }} />`;
  }

  /* Rolling text: the label rolls up and the same words roll in from below. */
  const Roll = ({ text }) => html`<span className="roll"><span>${text}</span><span aria-hidden="true">${text}</span></span>`;

  function Hub({ g, open, ready, p, onOpen, onMenu, tick }) {
    const dop = useTransform(p, [0, 0.7], [1, 0]);
    const show = ready && !open;
    const running = !!timer.drill;
    const st = typeof practiceStatus === "function" ? practiceStatus() : { label: "" };
    const name = typeof missionName === "function" ? missionName() : "Today";
    const size = Math.round(Math.min(g.W * 0.92, g.H * 0.5));
    return html`
      <${motion.div} className="layer home" data-m="home" style=${{ opacity: dop, pointerEvents: show ? "auto" : "none" }}>
      <${motion.div} className="home-in" initial=${{ opacity: 0 }}
          animate=${show ? { opacity: 1, visibility: "visible" } : { opacity: 0, transitionEnd: { visibility: "hidden" } }}
          transition=${{ duration: 0.5, ease: [0.62, 0, 0.2, 1] }}>
        <div className="home-top">
          <span className="ht-mark">${S.teamName ? S.teamName : html`Court<em>Coach</em>`}</span>
          <i className="ht-rule"></i>
          <span className="ht-date">${new Date().toLocaleDateString("en-US", { weekday: "long" })} · ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}</span>
        </div>
        <div className="home-ball">
          <${Ball} size=${size} active=${show} />
        </div>
        <button type="button" className="home-ritual" onClick=${() => openPodcast()}>
          <span className="hr-play" aria-hidden="true">${typeof AB !== "undefined" && AB.state === "playing" ? "⏸" : "▶"}</span>
          <span className="hr-txt">
            <b>${typeof AB !== "undefined" && AB.state === "playing" ? "Playing · Drive podcast" : "Drive podcast"}</b>
            <span>2-min briefing on the way to the gym</span>
          </span>
        </button>
        <div className="home-mid">${running ? (timer.running ? "Phase " + (timer.idx + 1) + " · " : "Paused · ") + fmtT(timer.leftSec) : st.label === "Mission complete" ? "Mission complete" : ""}</div>
      </${motion.div}>
      </${motion.div}>`;
  }

  /* Full-screen white menu. It wipes up from the bottom like a curtain,
   * then each word slides up out of its own slot. Tapping a word greys the
   * others, the words slide away, and the curtain lifts off the new page. */
  const EASE_PANEL = [0.76, 0, 0.24, 1], EASE_CONTENT = [0.62, 0, 0.2, 1];
  function Menu({ open, onClose, onGo }) {
    const items = [
      ["Practice", "practice"], ["Position Evaluator", "evaluator"], ["Court", "home"], ["Ask Coach", "coach"],
      ["Podcast", "podcast"], ["Team", "team"], ["Games", "drawer"],
    ];
    const [hot, setHot] = useState(null);
    useEffect(() => { if (open) setHot(null); }, [open]);
    const panelT = { duration: 1, ease: EASE_PANEL };
    const panelOutT = { duration: 1, ease: EASE_PANEL, delay: 0.2 };
    const label = {
      initial: { y: "105%" },
      animate: { y: 0, transition: { duration: 0.5, ease: EASE_CONTENT, delay: 0.7 } },
      exit: { y: "-105%", transition: { duration: 0.5, ease: EASE_CONTENT } },
    };
    const chrome = {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.5, ease: EASE_CONTENT, delay: 0.7 } },
      exit: { opacity: 0, transition: { duration: 0.5, ease: EASE_CONTENT } },
    };
    return html`<${AnimatePresence}>
      ${open ? html`<${motion.div} key="menu" className="menu" data-m="menu" initial=${{ y: "100%" }} animate=${{ y: 0, transition: panelT }} exit=${{ y: "-100%", transition: panelOutT }}>
        <${motion.div} className="menu-stage" initial=${{ y: "-100%" }} animate=${{ y: 0, transition: panelT }} exit=${{ y: "100%", transition: panelOutT }}>
          <${motion.div} className="menu-top" ...${chrome}>
            <button type="button" onClick=${() => onGo("hub")}><${Roll} text="CourtCoach" /></button>
            <button type="button" onClick=${onClose}><${Roll} text="Close" /></button>
          </${motion.div}>
          <nav className=${"menu-list" + (hot !== null ? " has-hot" : "")} onPointerLeave=${(e) => { if (e.pointerType === "mouse") setHot(null); }}>
            ${items.map(([text, id], i) => html`<button key=${id} type="button" className=${"menu-link" + (text.length > 12 ? " long" : "") + (hot === i ? " hot" : "")}
                onPointerEnter=${(e) => { if (e.pointerType === "mouse") setHot(i); }}
                onPointerDown=${() => setHot(i)}
                onClick=${() => { setHot(i); onGo(id); }}>
              <span className="menu-mask"><${motion.span} className="menu-word" ...${label}>${text}</${motion.span}></span>
            </button>`)}
          </nav>
        </${motion.div}>
      </${motion.div}>` : null}
    </${AnimatePresence}>`;
  }

  /* ======================================================================
     FRAME — the ring, split open, holding the page
     ====================================================================== */
  function Frame({ g, open, screen, onBack, onMenu, scrollRef, sx, so, kick, onSwipeStart }) {
    const slotRef = useRef(null);
    useLayoutEffect(() => {
      const app = document.getElementById("app");
      if (app && slotRef.current && app.parentNode !== slotRef.current) slotRef.current.appendChild(app);
    }, []);
    const Rf = g.Rf, sz = 2 * Rf;
    const idx = PAGE_ORDER.indexOf(screen);
    const ringAnim = open
      ? { scale: 1, y: 0, opacity: 1, rotate: 0 }
      : { scale: g.r / Rf, y: g.cy - g.fcy, opacity: 0, rotate: -30 };
    const ringTrans = open
      ? { default: { type: "spring", stiffness: 300, damping: 34 }, opacity: { duration: 0.18, delay: 0.05 } }
      : { default: { type: "spring", stiffness: 320, damping: 32 }, opacity: { duration: 0.14 } };
    const near = (a, span) => (i, ang) => Math.abs(((ang - a + 540) % 360) - 180) <= span;

    return html`
      <!-- page content -->
      <${motion.div} className="layer" style=${{ pointerEvents: open ? "auto" : "none" }}
          initial=${false}
          animate=${open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
          transition=${open ? { default: { type: "spring", stiffness: 380, damping: 34, delay: 0.06 }, opacity: { duration: 0.2, delay: 0.08 } } : { duration: 0.14 }}>
        <div className="frame-scroll" id="frameScroll" ref=${scrollRef} onPointerDown=${onSwipeStart}>
          <${motion.div} style=${{ x: sx, opacity: so }}>
            <div ref=${slotRef}></div>
          </${motion.div}>
        </div>
      </${motion.div}>

      <!-- top bar: brand (home), page title, optional Team Settings -->
      <${motion.div} className="frame-top" style=${{ pointerEvents: open ? "auto" : "none" }} initial=${false}
          animate=${{ opacity: open ? 1 : 0 }} transition=${{ duration: 0.2, delay: open ? 0.1 : 0 }}>
        <button type="button" className="ft-brand" onClick=${onBack}><${Roll} text="← Home" /></button>
        <div className="frame-title">${screen === "home" || screen === "evaluator" ? "Team" : (PAGE_TITLE[screen] || "")}</div>
        ${(screen === "home" || screen === "evaluator")
          ? html`<button type="button" className="ft-menu" onClick=${() => openTeamSettings()}>Settings</button>`
          : html`<span style=${{ width: 56 }}></span>`}
    </${motion.div}>`;
  }

  /* ======================================================================
     DRAWER — team + drills on a curved arc
     ====================================================================== */
  function buildItems(filter) {
    const out = [];
    if (filter !== "drills") for (const k of S.roster) out.push({ key: "k" + k.id, kind: "kid", id: k.id, name: k.name, glyph: String(k.number), sub: "#" + k.number + " · " + (k.placement ? positionName(k.placement.tryFirst) : "No position yet") });
    if (filter !== "kids") for (const d of allDrillsFlat()) out.push({ key: "d" + d.name, kind: "drill", drill: d, name: d.name, icon: STATION_ICON[d.station] || "ball", sub: d.minutes + " min · " + d.station });
    out.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
    return out;
  }

  function DrawerItem({ i, it, off, focus, p, g, onPick, guard }) {
    const calc = (o, f, pp) => {
      const pos = i * g.s0 - o - g.anchor;
      const rank = Math.abs(i * g.s0 - o) / g.s0;
      const delay = Math.min(rank * 0.06, 0.42);
      let loc = clamp((pp - delay) / (1 - 0.42), 0, 1);
      loc = 1 - Math.pow(1 - loc, 3);
      const th = pos / g.Ra + (1 - loc) * 0.75;          // fans in along the curve
      const d = Math.abs(pos - f) / g.s0;               // distance from the thumb
      const edge = Math.abs(th) > 1.15 ? clamp(1 - (Math.abs(th) - 1.15) * 4, 0, 1) : 1;
      return {
        x: g.acx + g.Ra * Math.cos(th) - 23,
        y: g.acy + g.Ra * Math.sin(th) - 23,
        sc: (0.66 + 0.56 * Math.exp((-d * d) / 4)) * (0.4 + 0.6 * loc),
        op: (0.38 + 0.62 * Math.exp((-d * d) / 9)) * loc * edge,
        lo: Math.exp((-d * d) / 5) * loc * edge,
      };
    };
    const src = [off, focus, p];
    const x = useTransform(src, ([o, f, pp]) => calc(o, f, pp).x);
    const y = useTransform(src, ([o, f, pp]) => calc(o, f, pp).y);
    const scale = useTransform(src, ([o, f, pp]) => calc(o, f, pp).sc);
    const opacity = useTransform(src, ([o, f, pp]) => calc(o, f, pp).op);
    const lo = useTransform(src, ([o, f, pp]) => calc(o, f, pp).lo);
    return html`<${motion.button} type="button" data-m="1" className=${"dr-item " + it.kind} style=${{ x, y, scale, opacity }}
        aria-label=${it.name} whileTap=${{ scale: 1.08 }} onClick=${() => { if (!guard()) onPick(it); }}>
      ${it.kind === "kid" ? it.glyph : html`<${Icon} name=${it.icon} />`}
      <${motion.span} className="dr-label" style=${{ opacity: lo }}><b>${it.name}</b><span>${it.sub}</span></${motion.span}>
    </${motion.button}>`;
  }

  function Drawer({ g, p, open, version, onClose, onPick }) {
    const [filter, setFilter] = useState("all");
    const items = useMemo(() => buildItems(filter), [filter, version]);
    const n = items.length;
    const maxOff = Math.max(0, (n - 1) * g.s0 - 2 * g.anchor); // last item rests low on the arc
    const off = useMotionValue(0);
    const focusT = useMotionValue(0);
    const focus = useSpring(focusT, { stiffness: 320, damping: 30 });
    const [letter, setLetter] = useState("#");
    const [scrub, setScrub] = useState(null);
    const st = useRef(null);
    const dragT = useRef(0);
    const azRef = useRef(null);
    const rootRef = useRef(null);
    const wheelT = useRef(null);
    const has = useMemo(() => new Set(items.map((it) => firstLetter(it.name))), [items]);

    useEffect(() => { off.set(0); }, [filter, version]);
    const letterAt = (v) => { const it = items[clamp(Math.round((v + g.anchor) / g.s0), 0, n - 1)]; return it ? firstLetter(it.name) : "#"; };
    useEffect(() => { setLetter(letterAt(off.get())); }, [items]);
    useMotionValueEvent(off, "change", (v) => { const L = letterAt(v); setLetter((o) => (o === L ? o : L)); });

    const settle = (velocity = 0) => {
      const target = clamp(Math.round((off.get() + velocity * 0.3) / g.s0) * g.s0, 0, maxOff);
      animate(off, target, { type: "spring", stiffness: 150, damping: 24, velocity, restDelta: 0.5 });
    };
    const onDown = (e) => {
      if (e.target.closest(".az, .dr-btn")) return;
      off.stop();
      st.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, off0: off.get(), mode: null, s: [[performance.now(), e.clientY]], over: 0, top: rootRef.current.getBoundingClientRect().top };
    };
    const onMove = (e) => {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      const dy = e.clientY - s.y0, dx = e.clientX - s.x0;
      if (!s.mode) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        s.mode = "drag";
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      }
      const now = performance.now();
      s.s.push([now, e.clientY]);
      while (s.s.length > 2 && now - s.s[0][0] > 90) s.s.shift();
      const raw = s.off0 - dy;
      s.over = 0;
      if (raw < 0) { s.over = -raw; off.set(-rubber(s.over, 90)); p.set(1 - Math.min(s.over / (g.H * 0.9), 0.4)); }
      else if (raw > maxOff) { off.set(maxOff + rubber(raw - maxOff, 90)); if (p.get() !== 1) p.set(1); }
      else { off.set(raw); if (p.get() !== 1) p.set(1); }
      const rel = clamp((e.clientY - s.top - g.acy) / g.Ra, -0.95, 0.95);
      focusT.set(Math.asin(rel) * g.Ra);
    };
    const onUp = (e) => {
      const s = st.current;
      if (!s || s.id !== e.pointerId) return;
      st.current = null;
      focusT.set(0);
      if (!s.mode) return;
      dragT.current = performance.now();
      const [t0, y0] = s.s[0], [t1, y1] = s.s[s.s.length - 1];
      const vy = ((y1 - y0) / Math.max(16, t1 - t0)) * 1000; // px/s, + = down
      if (s.over > 80 || (s.over > 16 && vy > 700)) { onClose(); animate(off, 0, { type: "spring", stiffness: 300, damping: 34 }); return; }
      if (p.get() < 1) animate(p, 1, { type: "spring", stiffness: 400, damping: 34 });
      settle(clamp(-vy, -4000, 4000));
    };
    const onWheel = (e) => {
      off.stop();
      off.set(clamp(off.get() + e.deltaY * 0.8, -30, maxOff + 30));
      clearTimeout(wheelT.current);
      wheelT.current = setTimeout(() => settle(0), 120);
    };
    const scrubAt = (clientY) => {
      const r = azRef.current.getBoundingClientRect();
      const L = LETTERS[clamp(Math.floor(((clientY - r.top) / r.height) * LETTERS.length), 0, LETTERS.length - 1)];
      const top = rootRef.current.getBoundingClientRect().top;
      setScrub((o) => {
        if (!o || o.L !== L) {
          let idx = items.findIndex((it) => { const f = firstLetter(it.name); return f === "#" ? L === "#" : L !== "#" && f >= L; });
          if (idx < 0) idx = L === "#" ? 0 : n - 1;
          animate(off, clamp(idx * g.s0 - g.anchor, 0, maxOff), { type: "spring", stiffness: 380, damping: 36 });
          buzz(3);
        }
        return { L, y: clamp(clientY - top, r.top - top, r.bottom - top) };
      });
    };
    const azDown = (e) => { e.stopPropagation(); off.stop(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} scrubAt(e.clientY); };
    const azMove = (e) => { if (e.currentTarget.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) scrubAt(e.clientY); };
    const azUp = () => setScrub(null);

    const guard = () => performance.now() - dragT.current < 300;
    const panelO = useTransform(p, [0.25, 1], [0, 1]);
    const panelX = useTransform(p, [0, 1], [-70, 0]);
    const azX = useTransform(p, [0.2, 1], [40, 0]);
    const Ri = g.Ra - 215;
    const P = (R, t) => [g.acx + R * Math.cos(t), g.acy + R * Math.sin(t)];
    const band = (() => {
      const [a, b] = P(Ri + 28, -0.62), [c, d] = P(Ri + 28, 0.62), [e2, f] = P(Ri - 28, 0.62), [h, k] = P(Ri - 28, -0.62);
      return `M ${a} ${b} A ${Ri + 28} ${Ri + 28} 0 0 1 ${c} ${d} L ${e2} ${f} A ${Ri - 28} ${Ri - 28} 0 0 0 ${h} ${k} Z`;
    })();
    const redArc = (() => { const [a, b] = P(g.Ra - 40, -1.05), [c, d] = P(g.Ra - 40, 1.05); return `M ${a} ${b} A ${g.Ra - 40} ${g.Ra - 40} 0 0 1 ${c} ${d}`; })();
    const btns = [
      { t: -0.42, id: "all", icon: "all", label: "All" },
      { t: -0.21, id: "kids", icon: "kids", label: "Team" },
      { t: 0.21, id: "drills", icon: "ball", label: "Drills" },
      { t: 0.42, id: "close", icon: "chevD", label: "Close" },
    ];
    const [lx, ly] = P(Ri, 0);
    const azTop = g.acy - g.H * 0.32, azH = g.H * 0.64;

    return html`<div className="drawer" ref=${rootRef} style=${{ pointerEvents: open ? "auto" : "none" }}
        onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp} onWheel=${onWheel}>
      <${motion.div} className="layer no-pe" style=${{ opacity: panelO, x: panelX }}>
        <svg width=${g.W} height=${g.H} style=${{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d=${band} fill="#0e1014" stroke="#323844" strokeWidth="1" />
          <path d=${redArc} fill="none" className="acc-s" strokeWidth="1.3" opacity=".85" />
        </svg>
      </${motion.div}>
      <${motion.div} className="layer" style=${{ opacity: panelO, x: panelX, pointerEvents: "none" }}>
        ${btns.map((b) => {
          const [x, y] = P(Ri, b.t);
          return html`<${Press} key=${b.id} className=${"dr-btn" + (b.id === filter ? " on" : "")} label=${b.label}
              style=${{ left: x, top: y, pointerEvents: open ? "auto" : "none" }} pulseStyle=${{ borderRadius: "50%" }}
              onClick=${() => (b.id === "close" ? onClose() : setFilter(b.id))}>
            <${Icon} name=${b.icon} />
          </${Press}>`;
        })}
        <div className="dr-letter" style=${{ left: lx, top: ly }}>
          <${AnimatePresence} mode="popLayout" initial=${false}>
            <${motion.b} key=${letter} initial=${{ opacity: 0, y: 10 }} animate=${{ opacity: 1, y: 0 }} exit=${{ opacity: 0, y: -10 }} transition=${{ duration: 0.14 }}>${letter}</${motion.b}>
          </${AnimatePresence}>
          <span>${n} ITEMS</span>
        </div>
      </${motion.div}>

      ${items.map((it, i) => html`<${DrawerItem} key=${it.key} i=${i} it=${it} off=${off} focus=${focus} p=${p} g=${g} onPick=${onPick} guard=${guard} />`)}

      <${motion.div} className="az" ref=${azRef} style=${{ top: azTop, height: azH, opacity: panelO, x: azX }}
          onPointerDown=${azDown} onPointerMove=${azMove} onPointerUp=${azUp} onPointerCancel=${azUp}>
        ${LETTERS.map((L) => html`<span key=${L} className=${(has.has(L) ? "has" : "") + (L === letter ? " cur" : "")}>${L}</span>`)}
      </${motion.div}>
      <${AnimatePresence}>
        ${scrub ? html`<${motion.div} key="bubble" className="az-bubble" style=${{ top: scrub.y }}
            initial=${{ scale: 0.4, opacity: 0 }} animate=${{ scale: 1, opacity: 1 }} exit=${{ scale: 0.4, opacity: 0 }}
            transition=${{ type: "spring", stiffness: 600, damping: 30 }}>${scrub.L}</${motion.div}>` : null}
      </${AnimatePresence}>
    </div>`;
  }

  /* ======================================================================
     DOCK
     ====================================================================== */
  function Dock({ g, screen, p, onNav, handlers }) {
    const y = useTransform(p, [0, 1], [0, 110]);
    const opacity = useTransform(p, [0, 0.6], [1, 0]);
    const btn = (d) => html`<${Press} key=${d.id} className=${"dock-btn" + ((d.id === "hub" ? screen === "hub" : screen === d.id) ? " on" : "")}
        label=${d.label} pulseStyle=${{ borderRadius: 999 }} onClick=${() => onNav(d.id)}>
      <span className="dock-ic"><${Icon} name=${d.icon} /></span><b>${d.label}</b>
    </${Press}>`;
    return html`<${motion.div} className="dock" style=${{ y, opacity, height: g.dockH }} ...${handlers}>
      <div className="dock-row">
        <div className="dock-cap">${DOCK.map(btn)}</div>
        <${motion.div} className="dock-round" aria-label="Team and games" role="button" tabIndex="0" data-handle="1"
            animate=${{ opacity: screen === "hub" ? 1 : 0, scale: screen === "hub" ? 1 : 0.6 }} transition=${{ duration: 0.2 }}
            style=${{ pointerEvents: screen === "hub" ? "auto" : "none" }}>
          <${Icon} name="all" />
        </${motion.div}>
      </div>
    </${motion.div}>`;
  }

  /* ======================================================================
     APP
     ====================================================================== */
  function App() {
    const { W, H } = useStage();
    const g = useMemo(() => geo(W, H), [W, H]);
    const [screen, setScreen] = useState("hub");
    const screenRef = useRef("hub");
    screenRef.current = screen;
    const [ready, setReady] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const drawerRef = useRef(false);
    drawerRef.current = drawerOpen;
    const [version, setVersion] = useState(0);
    const [tick, setTick] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);
    const p = useMotionValue(0);          // drawer progress 0..1
    const sx = useMotionValue(0);         // page swap/swipe offset
    const so = useMotionValue(1);
    const kick = useMotionValue(0);       // frame tick-band rotation
    const scrollRef = useRef(null);
    const swap = useRef({ token: 0 });
    const ignorePop = useRef(false);

    // live data refresh (timer, roster edits) — cheap: only the hub face re-renders
    useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
    useEffect(() => {
      const refresh = () => setTick((x) => x + 1);
      document.addEventListener("click", refresh);
      return () => document.removeEventListener("click", refresh);
    }, []);

    // the hub unfolds out of the splash dial
    useEffect(() => {
      const sp = document.getElementById("splash");
      if (!sp || sp.classList.contains("gone")) { setReady(true); return; }
      const mo = new MutationObserver(() => { if (sp.classList.contains("gone")) { setReady(true); mo.disconnect(); } });
      mo.observe(sp, { attributes: true, attributeFilter: ["class"] });
      return () => mo.disconnect();
    }, []);

    /* ----- navigation ----- */
    const histPush = (tag) => { try { history.pushState({ cc: tag }, ""); } catch (e) {} };
    const histPop = (tag) => {
      try { if (history.state && history.state.cc === tag) { ignorePop.current = true; history.back(); } } catch (e) {}
    };

    const swapTo = useCallback((page, dir) => {
      const tok = ++swap.current.token;
      const off = g.W * 0.32;
      animate(kick, kick.get() + dir * 24, { type: "spring", stiffness: 260, damping: 26 });
      animate(so, 0, { duration: 0.08 });
      animate(sx, -dir * off, { duration: 0.09, ease: [0.4, 0, 1, 1] }).then(() => {
        if (tok !== swap.current.token) return;
        go(page);
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        setScreen(page);
        sx.set(dir * off);
        animate(sx, 0, { type: "spring", stiffness: 420, damping: 38 });
        animate(so, 1, { duration: 0.18 });
      });
      buzz(4);
    }, [g.W]);

    const openPage = useCallback((page) => {
      const cur = screenRef.current;
      if (cur === page) return;
      if (cur === "hub") {
        swap.current.token++;
        go(page);
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        sx.set(0); so.set(1);
        setScreen(page);
        histPush("page");
        buzz(6);
      } else {
        const dir = Math.sign(PAGE_ORDER.indexOf(page) - PAGE_ORDER.indexOf(cur)) || 1;
        swapTo(page, dir);
      }
    }, [swapTo]);

    const toHub = useCallback(() => {
      if (screenRef.current === "hub") return;
      swap.current.token++;
      setScreen("hub");
      histPop("page");
      buzz(4);
    }, []);

    const openDrawer = useCallback((velocity = 0) => {
      if (screenRef.current !== "hub") return;
      if (!drawerRef.current) { setVersion((v) => v + 1); histPush("drawer"); }
      setDrawerOpen(true);
      animate(p, 1, { type: "spring", stiffness: 280, damping: 30, velocity });
      buzz(6);
    }, []);
    const closeDrawer = useCallback(() => {
      setDrawerOpen(false);
      animate(p, 0, { type: "spring", stiffness: 340, damping: 34 });
      histPop("drawer");
    }, []);

    useEffect(() => {
      const onPop = () => {
        if (ignorePop.current) { ignorePop.current = false; return; }
        if (drawerRef.current) { setDrawerOpen(false); animate(p, 0, { type: "spring", stiffness: 340, damping: 34 }); return; }
        if (screenRef.current !== "hub") { swap.current.token++; setScreen("hub"); }
      };
      window.addEventListener("popstate", onPop);
      const onKey = (e) => {
        if (e.key !== "Escape" || overlayOpen()) return;
        if (drawerRef.current) closeDrawer(); else toHub();
      };
      window.addEventListener("keydown", onKey);
      return () => { window.removeEventListener("popstate", onPop); window.removeEventListener("keydown", onKey); };
    }, []);

    const openItem = useCallback((id) => {
      switch (id) {
        case "start":
          openPage("practice");
          if (timer.drill) openTimer();
          return;
        case "warmup": {
          openPage("practice");
          const items = planItems();
          const wi = items.findIndex((x) => x.cat === "warmup");
          if (wi >= 0) startPlan(wi); else { startDrill(PLIB.warmup, [PLIB.warmup]); openTimer(); }
          return;
        }
        case "podcast": openPodcast(); return;
        case "team": openTeamSettings(); return;
      }
    }, [openPage]);

    const onPick = useCallback((it) => {
      if (it.kind === "kid") { openCard(it.id); return; }
      closeDrawer();
      openPage("practice");
      startDrill(it.drill);
      openTimer();
    }, [openPage, closeDrawer]);

    const onDockNav = (id) => {
      if (drawerRef.current) closeDrawer();
      if (id === "hub") toHub(); else openPage(id);
    };

    /* ----- swipe up on the dock opens the drawer ----- */
    const hd = useRef(null);
    const dockHandlers = {
      onPointerDown: (e) => {
        if (screenRef.current !== "hub" || drawerRef.current) return;
        p.stop();
        hd.current = { id: e.pointerId, y0: e.clientY, moved: false, handle: !!e.target.closest("[data-handle]"), s: [[performance.now(), e.clientY]] };
      },
      onPointerMove: (e) => {
        const s = hd.current;
        if (!s || s.id !== e.pointerId) return;
        const dy = e.clientY - s.y0;
        if (!s.moved) { if (dy > -8) return; s.moved = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} }
        const now = performance.now();
        s.s.push([now, e.clientY]);
        while (s.s.length > 2 && now - s.s[0][0] > 90) s.s.shift();
        p.set(clamp(-dy / (g.H * 0.45), 0, 1));
      },
      onPointerUp: (e) => {
        const s = hd.current;
        if (!s || s.id !== e.pointerId) return;
        hd.current = null;
        if (!s.moved) { if (s.handle) openDrawer(); return; }
        s.blockClick = true;
        const [t0, y0] = s.s[0], [t1, y1] = s.s[s.s.length - 1];
        const v = (y1 - y0) / Math.max(16, t1 - t0); // px/ms, - = up
        if (p.get() > 0.28 || v < -0.45) openDrawer(clamp(-v * 2, 0, 6));
        else animate(p, 0, { type: "spring", stiffness: 340, damping: 32 });
        dockDragAt.current = performance.now();
      },
      onPointerCancel: () => { if (hd.current && hd.current.moved) animate(p, 0, { type: "spring", stiffness: 340, damping: 32 }); hd.current = null; },
      onClickCapture: (e) => { if (performance.now() - dockDragAt.current < 320) { e.stopPropagation(); e.preventDefault(); } },
    };
    const dockDragAt = useRef(0);

    /* ----- swipe left/right between pages ----- */
    const sw = useRef(null);
    const onSwipeStart = (e) => {
      if (screenRef.current === "hub" || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.target.closest("input, textarea, select, .token, .docked-timer, .report-text")) return;
      sw.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), mode: null, el: e.currentTarget };
    };
    useEffect(() => {
      const move = (e) => {
        const s = sw.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
        if (!s.mode) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw.current = null; return; }
          if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          s.mode = "swipe";
          swap.current.token++;
          sx.stop(); so.stop();
          try { s.el.setPointerCapture(e.pointerId); } catch (err) {}
        }
        const i = PAGE_ORDER.indexOf(screenRef.current);
        const edge = (dx > 0 && i === 0) || (dx < 0 && i === PAGE_ORDER.length - 1);
        const x = edge ? rubber(Math.abs(dx), 60) * Math.sign(dx) : dx;
        s.edge = edge;
        sx.set(x);
        so.set(1 - Math.min(Math.abs(x) / g.W, 0.6));
        kick.set((s.kick0 === undefined ? (s.kick0 = kick.get()) : s.kick0) + x * 0.06);
      };
      const up = (e) => {
        const s = sw.current;
        if (!s || s.id !== e.pointerId) return;
        sw.current = null;
        if (s.mode !== "swipe") return;
        s.el.dataset.swiped = String(performance.now());
        const dx = sx.get();
        const v = (e.clientX - s.x0) / Math.max(1, performance.now() - s.t0);
        const i = PAGE_ORDER.indexOf(screenRef.current);
        const dir = dx < 0 ? 1 : -1;
        const next = PAGE_ORDER[i + dir];
        if (!s.edge && next && (Math.abs(dx) > g.W * 0.22 || Math.abs(v) > 0.5)) {
          const tok = ++swap.current.token;
          animate(so, 0, { duration: 0.09 });
          animate(sx, -dir * g.W * 0.6, { duration: 0.1, ease: [0.4, 0, 1, 1] }).then(() => {
            if (tok !== swap.current.token) return;
            go(next);
            if (scrollRef.current) scrollRef.current.scrollTop = 0;
            setScreen(next);
            sx.set(dir * g.W * 0.3);
            animate(sx, 0, { type: "spring", stiffness: 420, damping: 38 });
            animate(so, 1, { duration: 0.18 });
          });
          animate(kick, (s.kick0 || 0) + dir * 24, { type: "spring", stiffness: 260, damping: 26 });
          buzz(4);
        } else {
          animate(sx, 0, { type: "spring", stiffness: 500, damping: 36 });
          animate(so, 1, { duration: 0.15 });
          animate(kick, s.kick0 || 0, { type: "spring", stiffness: 300, damping: 30 });
        }
      };
      window.addEventListener("pointermove", move, true);
      window.addEventListener("pointerup", up, true);
      window.addEventListener("pointercancel", up, true);
      // a swipe must not also click the button it started on
      const clickGuard = (e) => {
        const sc = scrollRef.current;
        if (sc && sc.dataset.swiped && performance.now() - +sc.dataset.swiped < 320 && sc.contains(e.target)) { e.stopPropagation(); e.preventDefault(); }
      };
      window.addEventListener("click", clickGuard, true);
      return () => {
        window.removeEventListener("pointermove", move, true);
        window.removeEventListener("pointerup", up, true);
        window.removeEventListener("pointercancel", up, true);
        window.removeEventListener("click", clickGuard, true);
      };
    }, [g.W]);

    // pages outside React can ask to open another page: dispatchEvent(new CustomEvent("cc-open", { detail: "coach" }))
    useEffect(() => {
      const h = (e) => openPage(e.detail);
      window.addEventListener("cc-open", h);
      return () => window.removeEventListener("cc-open", h);
    }, [openPage]);

    useEffect(() => { document.body.dataset.screen = screen; }, [screen]);
    const open = screen !== "hub";

    return html`<${MotionConfig} reducedMotion="user">
      <div className="stage">
        <div className="layer no-pe sky-bg"></div>
        <${Frame} g=${g} open=${open} screen=${screen} onBack=${toHub} onMenu=${() => setMenuOpen(true)} scrollRef=${scrollRef}
          sx=${sx} so=${so} kick=${kick} onSwipeStart=${onSwipeStart} />
        <${Hub} g=${g} open=${open} ready=${ready} p=${p} onOpen=${openItem} onMenu=${() => setMenuOpen(true)} tick=${tick} />
        <${Drawer} g=${g} p=${p} open=${drawerOpen} version=${version} onClose=${closeDrawer} onPick=${onPick} />
        <${BottomDock} screen=${screen} onNav=${onDockNav} />
      </div>
    </${MotionConfig}>`;
  }

  ReactDOM.createRoot(document.getElementById("shell")).render(html`<${App} />`);
})();
