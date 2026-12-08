/* CourtCoach — practice.js
 * The practice builder: one plan for today, built from the game library in
 * data.js (warm-up → small-sided games → classic → sandlot →
 * huddle). Saved in S.plan. The Practice page shows the plan; Start runs
 * the timer through it block by block.
 * Each practice is a Mission: a name, a Team Code to shout, a Mission
 * Focus, and phases the timer calls out. (The drive podcast is in app.js.) */

const PLAN_LENGTHS = [45, 60, 75];
const PLAN_FOCUS = ["Mixed", "Shooting", "Lay-ups", "Passing", "Dribbling"];

function dayNum() { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
function todayKey() { return new Date().toDateString(); }
function teamCode() { return TEAM_CODES[dayNum() % TEAM_CODES.length]; }
function emphasisOfDay() { return EMPHASIS[(S.plan && S.plan.focus) || "Mixed"]; }
/* Today's date, plain: "Tuesday, Dec 8". */
function missionName() { return new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }); }

/* Every runnable block, by key. */
const PLIB = (() => {
  const m = {};
  const add = (o, cat, station) => { m[o.key] = { ...o, cat, station }; };
  add(WARMUP, "warmup", "Warm-up");
  for (const st of STATIONS) for (const g of GAMES[st]) add(g, "game", st);
  for (const c of CLASSICS) add(c, "classic", "Classic");
  add(SANDLOT, "sandlot", "Game");
  add(WATER, "water", "Break");
  add(HUDDLE, "huddle", "Huddle");
  return m;
})();
const GAME_KEYS = STATIONS.flatMap((st) => GAMES[st].map((g) => g.key));
const CLASSIC_KEYS = CLASSICS.map((c) => c.key);

function buildPlan(len, focus) {
  const day = dayNum();
  const order = focus === "Mixed"
    ? STATIONS.map((_, i) => STATIONS[(i + day) % STATIONS.length])
    : [focus, ...STATIONS.filter((s) => s !== focus)];
  const g = (st, n) => GAMES[st][(day + n) % GAMES[st].length].key;
  const first = focus === "Mixed" ? [g(order[0], 0), g(order[1], 0)] : [g(order[0], 0), g(order[0], 1)];
  const blocks = [{ key: "warmup", min: 8 }, { key: first[0], min: 10 }, { key: first[1], min: 8 }, { key: "water", min: 2 }];
  if (len >= 60) blocks.push({ key: g(order[focus === "Mixed" ? 2 : 1], 0), min: 8 });
  if (len >= 75) blocks.push({ key: g(order[3], 0), min: 8 }, { key: "water", min: 2 });
  blocks.push({ key: CLASSIC_KEYS[day % CLASSIC_KEYS.length], min: 8 });
  blocks.push({ key: "sandlot", min: 0 }, { key: "huddle", min: 3 });
  // Sandlot fills what's left; if that's too short, the classic gets it instead.
  const fill = () => len - blocks.reduce((s, b) => s + b.min, 0);
  let left = fill();
  if (left < 6) { blocks.splice(blocks.findIndex((b) => b.key === "sandlot"), 1); blocks.find((b) => CLASSIC_KEYS.includes(b.key)).min += left; }
  else blocks.find((b) => b.key === "sandlot").min = left;
  return { len, focus, date: todayKey(), blocks };
}

function ensurePlan() {
  const p = S.plan;
  if (!p || p.date !== todayKey() || p.blocks.some((b) => b.key.startsWith("hero:"))) { S.plan = buildPlan(p ? p.len : 60, p ? p.focus : "Mixed"); save(); }
  return S.plan;
}

function blockItem(b) {
  const it = PLIB[b.key];
  return it ? { ...it, minutes: b.min } : null;
}
function planItems() { return ensurePlan().blocks.map(blockItem).filter(Boolean); }

/* Choose the drill for a phase: every game in the app, grouped by skill. */
function drillOptionsHTML(cur) {
  const groups = STATIONS.map((st) => [st, GAMES[st].map((g) => g.key)]).concat([["Classic games", CLASSIC_KEYS]]);
  const used = new Set(ensurePlan().blocks.map((x) => x.key));
  return groups.map(([label, keys]) => '<optgroup label="' + esc(label) + '">' +
    keys.map((k) => '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(PLIB[k].name) +
      (k !== cur && used.has(k) ? " (already in today)" : "") + "</option>").join("") + "</optgroup>").join("");
}
function isSwappable(key) { return GAME_KEYS.includes(key) || CLASSIC_KEYS.includes(key); }
function setBlockKey(i, key) {
  const b = S.plan.blocks[i];
  if (!b || !PLIB[key] || b.key === key) return;
  b.key = key;
  save(); renderPractice();
  if (timer.auto && timer.queue.length === S.plan.blocks.length) { // a practice is running: update it too
    timer.queue = planItems();
    if (i === timer.idx) { loadDrill(i); openTimer(); } else { paintNext(); paintPick(); paintSwap(); }
  }
}

function swapBlock(i) {
  const b = S.plan.blocks[i];
  const pool = CLASSIC_KEYS.includes(b.key) ? CLASSIC_KEYS : GAME_KEYS.includes(b.key) ? GAME_KEYS : null;
  if (!pool) return;
  const used = new Set(S.plan.blocks.map((x) => x.key));
  for (let n = 1; n <= pool.length; n++) {
    const k = pool[(pool.indexOf(b.key) + n) % pool.length];
    if (!used.has(k)) { b.key = k; break; }
  }
  save(); renderPractice();
}

function startPlan(i) {
  const items = planItems();
  if (!items[i]) return;
  hideSheet("infoModal");
  if (i === 0) { // a fresh start: the schedule counts from now
    const lg = typeof todayLog === "function" && todayLog();
    if (lg) { lg.startAt = Date.now(); lg.done = []; save(); }
  }
  startDrill(items[i], items, { auto: true });
  openTimer();
}

/* ---------- Practice page ---------- */
function renderPractice() {
  const p = ensurePlan();
  const tc = teamCode();
  document.getElementById("missionName").textContent = missionName();
  document.getElementById("dayThought").textContent = "“" + tc.code + "”";
  document.getElementById("dayThoughtMeans").textContent = tc.means;
  document.getElementById("dayEmphasis").textContent = emphasisOfDay();
  document.getElementById("planMeta").textContent = "Today's practice · " + p.len + " min · " + (p.focus === "Mixed" ? "mixed skills" : p.focus.toLowerCase());

  const seg = document.getElementById("planLen");
  seg.innerHTML = PLAN_LENGTHS.map((n) => '<button type="button" class="chain-tab' + (p.len === n ? " on" : "") + '" data-len="' + n + '">' + n + " min</button>").join("");
  seg.querySelectorAll("[data-len]").forEach((b) => b.addEventListener("click", () => { S.plan = buildPlan(+b.dataset.len, p.focus); save(); renderPractice(); }));

  const fc = document.getElementById("planFocus");
  fc.innerHTML = PLAN_FOCUS.map((f) => '<button type="button" class="chain-tab' + (p.focus === f ? " on" : "") + '" data-focus="' + f + '">' + f + "</button>").join("");
  fc.querySelectorAll("[data-focus]").forEach((b) => b.addEventListener("click", () => { S.plan = buildPlan(p.len, b.dataset.focus); save(); renderPractice(); }));

  const list = document.getElementById("planList");
  list.innerHTML = "";
  let t = 0;
  p.blocks.forEach((b, i) => {
    const it = blockItem(b);
    if (!it) return;
    const row = document.createElement("div");
    const swappable = it.cat === "game" || it.cat === "classic";
    const now = timer.drill && timer.drill.name === it.name;
    row.className = "pc-row" + (now ? " now" : "");
    row.innerHTML =
      '<button type="button" class="ph-hit" data-open="' + i + '" aria-label="Open phase ' + (i + 1) + ": " + esc(it.name) + '"></button>' +
      '<span class="pc-t">' + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0") + "</span>" +
      '<span class="pc-main"><b class="pc-name">' + esc(it.name) + "</b>" +
        (now ? '<span class="pc-now">Running now</span>' : it.cue ? '<span class="pc-cue">' + esc(it.cue) + "</span>" : "") + "</span>" +
      '<span class="pc-min">' + b.min + "</span>" +
      (swappable ? '<label class="ph-swap pc-swap" aria-label="Choose a different drill">↻<select data-pick="' + i + '">' + drillOptionsHTML(b.key) + "</select></label>" : '<span class="pc-swap-gap"></span>');
    list.appendChild(row);
    t += b.min;
  });
  list.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => openBlock(+el.dataset.open)));
  list.querySelectorAll("[data-pick]").forEach((el) => {
    el.addEventListener("click", (e) => e.stopPropagation());
    el.addEventListener("change", () => setBlockKey(+el.dataset.pick, el.value));
  });
  rvWatch(document.getElementById("page-practice"));
  requestAnimationFrame(() => { drawChain(seg); drawChain(fc); });
}

/* Text and cards come into focus (blur → sharp) as they scroll in. */
const rvIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
  es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); } });
}, { threshold: 0.12 }) : null;
function rvWatch(root) {
  if (!root) return;
  root.querySelectorAll(".rv:not(.in)").forEach((el) => { if (rvIO) rvIO.observe(el); else el.classList.add("in"); });
}

/* Cards lean toward your finger, like a pane of glass. */
function tilt(card) {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const set = (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty("--ry", (x * 7).toFixed(2) + "deg");
    card.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg");
    card.style.setProperty("--gx", ((x + 0.5) * 100).toFixed(0) + "%");
    card.style.setProperty("--gy", ((y + 0.5) * 100).toFixed(0) + "%");
    card.classList.add("lean");
  };
  const off = () => { card.classList.remove("lean"); card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); };
  card.addEventListener("pointermove", set);
  card.addEventListener("pointerdown", set);
  card.addEventListener("pointerleave", off);
  card.addEventListener("pointerup", off);
  card.addEventListener("pointercancel", off);
}

/* Chained tabs: one outline that runs around every tab, pinching in
 * between them like links in a chain. Drawn as one SVG path from the
 * tabs' measured positions. */
function drawChain(row) {
  if (!row || !row.offsetParent) return;
  const tabs = [...row.querySelectorAll(".chain-tab")];
  if (!tabs.length) return;
  const H = tabs[0].offsetHeight, W = row.scrollWidth, r = H / 2, pinch = H * 0.3, t = 0.75;
  const xs = tabs.map((b) => [b.offsetLeft, b.offsetLeft + b.offsetWidth]);
  let top = "M " + (xs[0][0] + r) + " " + t, bot = "";
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i][1], b2 = xs[i + 1][0], m = (a + b2) / 2;
    top += " L " + (a - r * 0.7) + " " + t +
      " C " + (a - r * 0.1) + " " + t + " " + (m - 6) + " " + pinch + " " + m + " " + pinch +
      " C " + (m + 6) + " " + pinch + " " + (b2 + r * 0.1) + " " + t + " " + (b2 + r * 0.7) + " " + t;
    bot = " L " + (b2 + r * 0.7) + " " + (H - t) +
      " C " + (b2 + r * 0.1) + " " + (H - t) + " " + (m + 6) + " " + (H - pinch) + " " + m + " " + (H - pinch) +
      " C " + (m - 6) + " " + (H - pinch) + " " + (a - r * 0.1) + " " + (H - t) + " " + (a - r * 0.7) + " " + (H - t) + bot;
  }
  const last = xs[xs.length - 1][1];
  top += " L " + (last - r) + " " + t + " A " + (r - t) + " " + (r - t) + " 0 0 1 " + (last - r) + " " + (H - t);
  const d = top + bot + " L " + (xs[0][0] + r) + " " + (H - t) + " A " + (r - t) + " " + (r - t) + " 0 0 1 " + (xs[0][0] + r) + " " + t + " Z";
  let svg = row.querySelector("svg.chain-line");
  if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "chain-line"); svg.setAttribute("aria-hidden", "true"); row.prepend(svg); }
  svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.innerHTML = '<path d="' + d + '"/>';
  // the glass bubble glides (with a little bounce) from the last pick to the new one
  const on = row.querySelector(".chain-tab.on");
  if (!on) return;
  let ind = row.querySelector(".chain-ind");
  const to = { l: on.offsetLeft + 6, w: on.offsetWidth - 12 };
  if (!ind) {
    ind = document.createElement("span"); ind.className = "chain-ind"; ind.setAttribute("aria-hidden", "true");
    row.appendChild(ind);
    const from = row._ind || to;
    ind.style.transition = "none"; ind.style.left = from.l + "px"; ind.style.width = from.w + "px";
    ind.getBoundingClientRect();
    ind.style.transition = "";
  }
  ind.style.left = to.l + "px"; ind.style.width = to.w + "px";
  row._ind = to;
}
if ("ResizeObserver" in window) {
  const ro = new ResizeObserver((es) => es.forEach((e) => drawChain(e.target)));
  ["planLen", "planFocus"].forEach((id) => ro.observe(document.getElementById(id)));
}

/* Block sheet: cue, animated diagram, how to run, levels, points. */
function openBlock(i) {
  const b = ensurePlan().blocks[i];
  const it = b && blockItem(b);
  if (!it) return;
  const body = document.getElementById("infoBody");
  const sec = (h, inner) => inner ? '<div class="card-field"><label>' + h + "</label>" + inner + "</div>" : "";
  const listOf = (arr) => arr && arr.length ? "<ol class='blk-list'>" + arr.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" : "";
  body.innerHTML =
    '<div class="sheet-head"><h3>' + esc(it.name) + '</h3><button class="round-btn dark" data-close type="button">✕</button></div>' +
    '<div class="blk-kicker">Phase ' + (i + 1) + " · " + esc(it.station) + " · " + b.min + " min</div>" +
    (it.cue ? '<div class="blk-cue">“' + esc(it.cue) + '”</div>' : "") +
    (it.diagram ? '<div class="blk-diagram" id="blkDiagram"></div>' : "") +
    sec("HOW TO RUN", "<p>" + esc(it.run) + "</p>") +
    (it.moves ? sec("THE MOVES · THE TIMER CALLS EACH ONE", listOf(it.moves.map((m) => m.name + " — " + m.cue))) : "") +
    (it.levels ? sec("LEVELS", '<div class="blk-levels">' + it.levels.map((l, n) => '<div class="lvl lvl-' + n + '">' + esc(l) + "</div>").join("") + "</div>") : "") +
    sec("COACHING POINTS", listOf(it.points)) +
    (it.equipment ? sec("EQUIPMENT", "<p>" + esc(it.equipment) + "</p>") : "") +
    '<div class="card-actions"><button class="add-btn" data-start type="button">▶ Start practice here</button></div>';
  showSheet("infoModal");
  if (it.diagram) drawDiagram(document.getElementById("blkDiagram"), it.diagram);
  body.querySelector("[data-close]").addEventListener("click", () => hideSheet("infoModal"));
  body.querySelector("[data-start]").addEventListener("click", () => {
    const idx = planItems().findIndex((x) => x.name === it.name);
    startPlan(Math.max(0, idx));
  });
}

document.getElementById("startPractice").addEventListener("click", () => startPlan(0));
document.getElementById("driveLessonBtn").addEventListener("click", () => openPodcast());
