/* CourtCoach — fx.js
 * Motion for the parts of the interface app.js draws itself. Nothing here
 * changes data or app logic: it only listens to the DOM app.js produces and
 * adds transform/opacity motion on top.
 *   1. Tap feedback on every legacy button (scale .94 → spring back + red glow
 *      pulse), carried over to the re-rendered element when app.js redraws.
 *   2. The half-circle dial: drill timer (driven by #timerClock) + splash clock.
 *   3. Docked timer: progress gauge + pull-down follow.
 *   4. Sheets: drag the top down to dismiss.
 *   5. Information unfolds in sequence (results, drills, chat, sheets). */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  /* ---------- 1. Tap feedback ---------- */
  const PRESS_SEL = "button, .roster-row";
  let pressed = null, pressSig = null, pressXY = null;

  function signature(el) {
    const root = el.parentElement && el.parentElement.closest("[id]");
    return { tag: el.tagName, cls: el.classList[0] || "", text: el.textContent.trim(), data: JSON.stringify(Object.assign({}, el.dataset)), root };
  }
  function findReborn(sig) {
    if (!sig.root || !sig.root.isConnected || !sig.cls) return null;
    const list = sig.root.querySelectorAll(sig.tag.toLowerCase() + "." + CSS.escape(sig.cls));
    for (const c of list) {
      if (c.textContent.trim() === sig.text && JSON.stringify(Object.assign({}, c.dataset)) === sig.data) return c;
    }
    return null;
  }
  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(PRESS_SEL);
    if (!el || el.closest("[data-m]") || el.disabled) return;
    pressed = el; pressSig = signature(el); pressXY = [e.clientX, e.clientY];
    el.classList.add("fx-press", "is-press");
  }, true);
  document.addEventListener("pointermove", (e) => {
    if (!pressed || !pressXY) return;
    if (Math.abs(e.clientX - pressXY[0]) + Math.abs(e.clientY - pressXY[1]) > 12) { pressed.classList.remove("is-press"); pressed = null; }
  }, true);
  const release = (e) => {
    if (!pressed) return;
    const el = pressed, sig = pressSig;
    pressed = null;
    el.classList.remove("is-press");
    if (e.type !== "pointerup") return;
    el.classList.remove("fx-pulse"); void el.offsetWidth; el.classList.add("fx-pulse");
    setTimeout(() => el.classList.remove("fx-pulse"), 460);
    // app.js often redraws the list on click: carry the feedback to the new element.
    requestAnimationFrame(() => {
      if (el.isConnected) return;
      const n = findReborn(sig);
      if (!n) return;
      n.classList.add("fx-press", "fx-reborn");
      setTimeout(() => n.classList.remove("fx-reborn"), 700);
    });
  };
  document.addEventListener("pointerup", release, true);
  document.addEventListener("pointercancel", release, true);

  /* ---------- 2. The half-circle dial ---------- */
  function ringSVG(R) {
    // Value v sits at ring angle -6v (clockwise from 3 o'clock); rotating the ring
    // by +6·current brings the current value to the pill at 3 o'clock.
    let ticks = "", labels = "";
    for (let v = 0; v < 60; v++) {
      const a = -v * 6, long = v % 5 === 0;
      ticks += `<line class="tk${long ? " l" : ""}" x1="${R - (long ? 14 : 8)}" y1="0" x2="${R - 2}" y2="0" transform="rotate(${a})"/>`;
      if (long) labels += `<text x="${R - 30}" y="0" text-anchor="middle" dominant-baseline="central" transform="rotate(${a})">${String(v).padStart(2, "0")}</text>`;
    }
    return `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}">${ticks}${labels}</svg>`;
  }
  function trackSVG(R) {
    const r = R + 8, rr = R + 8;
    const p = (deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
    const [a1, b1] = p(-8), [a2, b2] = p(8);
    return `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" style="overflow:visible">
      <path class="trk" d="M 0 ${-rr} A ${rr} ${rr} 0 0 1 0 ${rr}"/>
      <path class="trk" d="M 0 ${-(R - 44)} A ${R - 44} ${R - 44} 0 0 1 0 ${R - 44}" opacity=".6"/>
      <path class="trk-red" d="M ${a1} ${b1} A ${r} ${r} 0 0 1 ${a2} ${b2}"/>
    </svg>`;
  }
  function setupDial(dialEl, ringEl) {
    const R = 160;
    ringEl.innerHTML = ringSVG(R);
    const track = dialEl.querySelector(".dial-track");
    if (track) track.innerHTML = trackSVG(R);
  }
  function flip(el, text) {
    if (el.textContent === text) return;
    el.textContent = text;
    el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip");
  }

  // Drill timer dial — reads #timerClock (written by app.js paintTimer()).
  const tClock = $("#timerClock"), tDial = $("#timerDial"), tRing = $("#dialRing");
  if (tClock && tDial && tRing) {
    setupDial(tDial, tRing);
    const tMin = $("#dialMin"), tSec = $("#dialSec"), tProg = $("#dialProgress"), tTot = $("#dialTotal");
    let ang = null;
    const paint = () => {
      const m = /^(\d+):(\d+)$/.exec(tClock.textContent.trim());
      if (!m) return;
      const left = +m[1] * 60 + +m[2];
      const target = 6 * left;
      if (ang === null) { ang = target; tRing.style.transition = "none"; requestAnimationFrame(() => (tRing.style.transition = "")); }
      else {
        let d = target - ang;
        if (Math.abs(d) > 30) { // new drill / back / next: one deliberate rewind sweep
          d = (((d % 360) + 360) % 360) + 360;
          tRing.classList.add("spin"); setTimeout(() => tRing.classList.remove("spin"), 1100);
        }
        ang += d;
      }
      tRing.style.transform = `rotate(${ang}deg)`;
      flip(tMin, m[1].padStart(2, "0"));
      flip(tSec, m[2].padStart(2, "0"));
      const total = (typeof timer !== "undefined" && timer.totalSec) || 0;
      const frac = total ? Math.min(1, Math.max(0, 1 - left / total)) : 0;
      tProg.style.transform = `rotate(${180 * frac}deg)`;
      tTot.textContent = typeof timer !== "undefined" && timer.drill ? "of " + timer.drill.minutes + " min" : "";
    };
    new MutationObserver(paint).observe(tClock, { childList: true, characterData: true, subtree: true });
    paint();
    const pauseBtn = $("#timerPause");
    if (pauseBtn) new MutationObserver(() => tDial.classList.toggle("paused", pauseBtn.textContent.trim() === "Resume"))
      .observe(pauseBtn, { childList: true, characterData: true, subtree: true });
  }

  // Splash dial — the current time, sweeping in.
  const sDial = $("#splashDial"), sRing = $("#splashRing");
  if (sDial && sRing) {
    setupDial(sDial, sRing);
    const now = new Date();
    $("#splashHour").textContent = String(now.getHours()).padStart(2, "0");
    $("#splashMin").textContent = String(now.getMinutes()).padStart(2, "0");
    sRing.style.transition = "none";
    sRing.style.transform = `rotate(${6 * now.getMinutes() + 90}deg)`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sRing.style.transition = "transform 1s cubic-bezier(.16,1,.3,1)";
      sRing.style.transform = `rotate(${6 * now.getMinutes()}deg)`;
    }));
  }

  /* ---------- 3. Docked timer: gauge + pull-down follow ---------- */
  const dockZone = $("#dockZone");
  if (dockZone) {
    let lastDocked = null;
    const gauge = () => {
      const g = $("#dockedTimer .docked-gauge i");
      if (!g || typeof timer === "undefined" || !timer.totalSec) return;
      g.style.transform = `scaleX(${Math.min(1, Math.max(0, 1 - timer.leftSec / timer.totalSec))})`;
    };
    new MutationObserver(() => {
      const dt = $("#dockedTimer");
      if (dt && dt !== lastDocked) {
        lastDocked = dt;
        dt.insertAdjacentHTML("beforeend", '<div class="docked-gauge"><i></i></div>');
        attachPull(dt);
        const sc = document.getElementById("frameScroll");
        if (sc) sc.scrollTo({ top: 0, behavior: "smooth" });
      }
      gauge();
    }).observe(dockZone, { childList: true, subtree: true, characterData: true });
  }
  function attachPull(el) {
    let y0 = null, id = null;
    el.addEventListener("pointerdown", (e) => { id = e.pointerId; y0 = e.clientY; el.classList.remove("fx-release"); el.classList.add("fx-pull"); });
    el.addEventListener("pointermove", (e) => {
      if (id !== e.pointerId || y0 === null) return;
      const dy = Math.max(0, e.clientY - y0);
      el.style.transform = `translateY(${Math.min(30, dy * 0.6)}px)`;
    });
    const end = () => { id = null; y0 = null; el.classList.remove("fx-pull"); el.classList.add("fx-release"); el.style.transform = ""; };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  /* ---------- 4. Sheets: drag the top down to dismiss ---------- */
  let sd = null;
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".sheet-card");
    if (!card || e.target.closest("input, textarea, select")) return;
    const r = card.getBoundingClientRect();
    if (e.clientY - r.top > 70) return;
    sd = { card, id: e.pointerId, y0: e.clientY, t0: performance.now(), dy: 0, on: false };
  }, true);
  document.addEventListener("pointermove", (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const dy = e.clientY - sd.y0;
    if (!sd.on) { if (dy < 8) return; sd.on = true; sd.card.classList.add("fx-drag"); }
    sd.dy = Math.max(0, dy);
    sd.card.style.transform = `translateY(${sd.dy}px)`;
  }, true);
  const sheetEnd = (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const s = sd; sd = null;
    if (!s.on) return;
    const v = s.dy / Math.max(1, performance.now() - s.t0);
    s.card.classList.remove("fx-drag");
    s.card.style.transform = "";
    if (s.dy > 110 || (s.dy > 30 && v > 0.6)) {
      const sheet = s.card.closest(".sheet");
      if (sheet) { sheet.classList.add("hidden"); buzz(5); }
    }
  };
  document.addEventListener("pointerup", sheetEnd, true);
  document.addEventListener("pointercancel", sheetEnd, true);
  // suppress the click that ends a drag (so the close button under the finger doesn't double-fire)
  document.addEventListener("click", (e) => {
    if (e.target.closest(".sheet-card") && document.querySelector(".sheet-card.fx-drag")) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* ---------- 5. Information unfolds in sequence ---------- */
  function unfold(nodes, max = 12) {
    let i = 0;
    for (const n of nodes) {
      if (!(n instanceof HTMLElement)) continue;
      if (i >= max) break;
      n.style.setProperty("--i", i++);
      n.classList.remove("fx-in"); void n.offsetWidth; n.classList.add("fx-in");
    }
  }
  // Station drills: fan in when a station opens.
  const sDrills = $("#stationDrills");
  if (sDrills) new MutationObserver(() => {
    const rows = sDrills.querySelectorAll(".drill-row");
    if (rows.length) unfold(rows);
  }).observe(sDrills, { childList: true });

  // Placements: only when "Place everyone" was just tapped (results also redraw on every pick).
  const results = $("#evalResults"), placeBtn = $("#placeEveryone");
  let placeArmed = false;
  if (placeBtn) placeBtn.addEventListener("click", () => { placeArmed = true; }, true);
  if (results) new MutationObserver(() => {
    if (!placeArmed) return;
    placeArmed = false;
    results.classList.remove("fx-scan"); void results.offsetWidth;
    results.style.setProperty("--scan-h", results.offsetHeight + "px");
    results.classList.add("fx-scan");
    unfold(results.children, 14);
    buzz(8);
  }).observe(results, { childList: true });

  // Lists that grow: animate only what's new.
  function growWatch(id, pick) {
    const el = document.getElementById(id);
    if (!el) return;
    let count = el.children.length;
    new MutationObserver(() => {
      const n = el.children.length;
      if (n > count) unfold(pick(el, n - count));
      count = n;
    }).observe(el, { childList: true });
  }
  const lastN = (el, k) => Array.from(el.children).slice(-k);
  const firstN = (el, k) => Array.from(el.children).slice(0, k);
  growWatch("chatLog", lastN);
  growWatch("briefChatLog", lastN);
  growWatch("rosterList", lastN);
  growWatch("sourceList", lastN);
  growWatch("reportList", firstN);

  // Sheets: their content arrives in a quick sequence as the card springs up.
  document.querySelectorAll(".sheet").forEach((sh) => {
    let wasHidden = sh.classList.contains("hidden");
    new MutationObserver(() => {
      const hidden = sh.classList.contains("hidden");
      if (wasHidden && !hidden) {
        const card = sh.querySelector(".sheet-card");
        const parts = card.querySelectorAll(":scope > *, :scope > div > .fix-item, :scope > .card-field");
        unfold(parts, 10);
        buzz(4);
      }
      wasHidden = hidden;
    }).observe(sh, { attributes: true, attributeFilter: ["class"] });
  });
})();
