/* CourtCoach — diagram.js
 * Animated drill diagrams on a half court (SVG). One shared animation loop
 * moves every visible diagram; a diagram stops itself when it leaves the page.
 * Only SVG transforms change per frame. With reduced motion, players are
 * shown at their start spots with their paths drawn.
 *
 *   drawDiagram(container, spec)  — spec format: see data.js. */

const Diagram = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const live = new Set();
  let raf = 0;
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // Position at loop time t (0..1) from keyframes [[t, x, y], ...].
  function at(f, t) {
    if (t <= f[0][0]) return [f[0][1], f[0][2]];
    for (let i = 1; i < f.length; i++) {
      if (t <= f[i][0]) {
        const a = f[i - 1], b = f[i];
        const u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; // ease in-out
        return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
      }
    }
    const z = f[f.length - 1];
    return [z[1], z[2]];
  }

  // The court in CourtCoach's dial style: a tick ring around the basket
  // (the same ticks as the hub and the timer dial) and corner brackets.
  let uidN = 0;
  function court(svg) {
    const id = "dgGlow" + (++uidN);
    const defs = el("defs", {}, svg);
    const f = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
    el("feGaussianBlur", { stdDeviation: "1.2", result: "b" }, f);
    const m = el("feMerge", {}, f);
    el("feMergeNode", { in: "b" }, m); el("feMergeNode", { in: "SourceGraphic" }, m);
    svg.dataset.glow = id;

    // a real gym floor: the maple texture, a lacquer shine, a painted key
    const wid = "dgWood" + uidN, sh = "dgShine" + uidN;
    const pat = el("pattern", { id: wid, width: 80, height: 80, patternUnits: "userSpaceOnUse" }, defs);
    el("image", { href: window.WOOD || "", width: 80, height: 80, preserveAspectRatio: "none" }, pat);
    const rg = el("radialGradient", { id: sh, cx: "50%", cy: "22%", r: "70%" }, defs);
    el("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": ".38" }, rg);
    el("stop", { offset: ".45", "stop-color": "#fff", "stop-opacity": ".08" }, rg);
    el("stop", { offset: "1", "stop-color": "#000", "stop-opacity": ".08" }, rg);
    el("rect", { x: 0.5, y: 0.5, width: 99, height: 93, class: "dg-floor", style: "fill:url(#" + wid + ")" }, svg);
    el("rect", { x: 36, y: 1, width: 28, height: 36, class: "dg-paint" }, svg);
    el("rect", { x: 0.5, y: 0.5, width: 99, height: 93, style: "fill:url(#" + sh + ")", "pointer-events": "none" }, svg);
    const g = el("g", { class: "dg-court" }, svg);
    el("rect", { x: 36, y: 1, width: 28, height: 36 }, g);           // lane
    el("path", { d: "M 36 37 A 14 14 0 0 0 64 37" }, g);             // free-throw circle
    el("path", { d: "M 8 1 L 8 16 A 42 40 0 0 0 92 16 L 92 1" }, g); // arc
    // dial ticks on a ring around the basket
    const t = el("g", { class: "dg-ticks" }, svg);
    for (let a = 8; a <= 172; a += 6) {
      const r = (a - 8) % 30 === 0 ? 4 : 2, rad = (a * Math.PI) / 180, R = 46;
      el("line", { x1: 50 + R * Math.cos(rad), y1: 9 + R * Math.sin(rad), x2: 50 + (R - r) * Math.cos(rad), y2: 9 + (R - r) * Math.sin(rad),
        class: (a - 8) % 30 === 0 ? "l" : "" }, t);
    }
    // corner brackets
    const b = el("g", { class: "dg-brk" }, svg);
    for (const [x, y, dx, dy] of [[2, 2, 1, 1], [98, 2, -1, 1], [2, 92, 1, -1], [98, 92, -1, -1]])
      el("path", { d: `M ${x} ${y + 6 * dy} L ${x} ${y} L ${x + 6 * dx} ${y}` }, b);
    el("line", { x1: 43, y1: 5, x2: 57, y2: 5, class: "dg-board" }, svg);
    el("circle", { cx: 50, cy: 9, r: 3, class: "dg-rim", filter: `url(#${id})` }, svg);
  }

  function draw(container, spec) {
    container.innerHTML = "";
    if (!spec) return;
    const svg = el("svg", { viewBox: "0 0 100 94", class: "dg", role: "img", "aria-label": "Animated drill diagram" }, container);
    court(svg);
    for (const c of spec.cones || []) el("path", { d: `M ${c[0]} ${c[1] - 2.6} L ${c[0] + 2.2} ${c[1] + 1.6} L ${c[0] - 2.2} ${c[1] + 1.6} Z`, class: "dg-cone" }, svg);
    // movement trails
    for (const a of spec.actors) {
      if (a.f.length < 2) continue;
      const pts = a.f.map((k) => k[1] + "," + k[2]).join(" ");
      el("polyline", { points: pts, class: "dg-trail " + (a.k === "b" ? "ball" : a.k), filter: `url(#${svg.dataset.glow})` }, svg);
    }
    const nodes = spec.actors.map((a) => {
      const g = el("g", { class: "dg-actor " + a.k }, svg);
      if (a.k === "b") el("circle", { r: 2.3, class: "dg-ball", filter: `url(#${svg.dataset.glow})` }, g);
      else {
        el("circle", { r: 4.6, class: a.k === "x" ? "dg-x" : "dg-o", filter: a.k === "x" ? "" : `url(#${svg.dataset.glow})` }, g);
        if (a.n) { const t = el("text", { y: 1.6, "text-anchor": "middle", class: "dg-label" }, g); t.textContent = a.n; }
      }
      return { g, f: a.f };
    });
    const item = { svg, nodes, dur: (spec.dur || 4) * 1000, t0: performance.now() };
    place(item, 0);
    if (!reduce()) { live.add(item); if (!raf) raf = requestAnimationFrame(loop); }
  }

  function place(item, t) {
    for (const n of item.nodes) {
      const [x, y] = at(n.f, t);
      n.g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    }
  }

  function loop(now) {
    for (const item of live) {
      if (!item.svg.isConnected) { live.delete(item); continue; }
      place(item, ((now - item.t0) % item.dur) / item.dur);
    }
    raf = live.size ? requestAnimationFrame(loop) : 0;
  }

  return { draw };
})();

function drawDiagram(container, spec) { Diagram.draw(container, spec); }
