/* CourtCoach — app.js
 * State (localStorage), navigation, and every screen's behaviour.
 * Pages: Evaluator (first; roster merged in) · Home · Practice · Ask Coach. */

const LS_KEY = "courtcoach-plain-v1";

function defaultState() {
  return {
    roster: [],        // the coach adds their team on first open
    evalPicks: {},     // kidId -> { station: sentenceIndex|null }
    heightOrder: [],   // kidIds, tallest first
    chat: [],          // Ask Coach messages
  };
}

let S = load();
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.roster)) {
        // Old saves held 9 made-up demo kids (ids "k-..."): take them out.
        const demo = s.roster.filter((k) => /^k-/.test(k.id));
        if (demo.length) {
          s.roster = s.roster.filter((k) => !/^k-/.test(k.id));
          demo.forEach((k) => { if (s.evalPicks) delete s.evalPicks[k.id]; });
          s.heightOrder = (s.heightOrder || []).filter((id) => !/^k-/.test(id));
        }
        return s;
      }
    }
  } catch (e) { /* fall through */ }
  return defaultState();
}
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} }
function kid(id) { return S.roster.find((k) => k.id === id); }
function uid() { return "id-" + Math.random().toString(36).slice(2, 9); }
function esc(t) { return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* Gradient pill: a round badge on the left, one big line, one small line.
 * Colors cycle so a list reads like a row of bright tags. */
const GP_TONES = 6;
function gpHTML(i, badge, big, small, extra) {
  return '<span class="gp-badge"><span>' + badge + '</span></span>' +
    '<span class="gp-txt"><span class="gp-big">' + big + '</span>' + (small ? '<span class="gp-small">' + small + "</span>" : "") + "</span>" + (extra || "");
}
function gpClass(i) { return "gp gp-t" + (i % GP_TONES) + " gp-w" + (i % 4); }
/* Pills float up into place as they scroll into view. */
const gpIO = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
  es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("gp-in"); gpIO.unobserve(e.target); } });
}, { rootMargin: "0px 0px -6% 0px", threshold: 0.15 }) : null;
function gpWatch(root) {
  if (!root) return;
  root.querySelectorAll(".gp:not(.gp-in)").forEach((el, n) => {
    el.style.setProperty("--gp-d", (n % 6) * 55 + "ms");
    if (gpIO) gpIO.observe(el); else el.classList.add("gp-in");
  });
}

/* ---------- Splash + navigation ---------- */
const PAGES = ["evaluator", "home", "practice", "coach"];
let currentPage = "home";

function go(page) {
  currentPage = page;
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + page));
  window.scrollTo(0, 0);
}

window.addEventListener("DOMContentLoaded", () => {
  renderAll();
  go("home");
  restoreRun();
});

function renderAll() {
  paintSample();
  renderEvaluator();
  renderCourt();
  renderCallouts();
  if (typeof renderPractice === "function") renderPractice();
  renderRoster();
  renderChat();
}

/* ---------- Evaluator page ---------- */
function picksFor(id) {
  if (!S.evalPicks[id]) S.evalPicks[id] = { "Shooting": null, "Lay-ups": null, "Passing": null, "Dribbling": null };
  return S.evalPicks[id];
}

let evalAt = 0; // which kid the coach is evaluating right now
function renderEvaluator() {
  // Step 1: height chips
  const chips = document.getElementById("heightChips");
  chips.innerHTML = "";
  for (const k of S.roster) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "kid-chip" + (S.heightOrder.includes(k.id) ? " picked" : "");
    b.textContent = "#" + k.number + " " + k.name;
    b.addEventListener("click", () => {
      if (!S.heightOrder.includes(k.id)) { S.heightOrder.push(k.id); save(); renderEvaluator(); }
    });
    chips.appendChild(b);
  }
  document.getElementById("heightOrder").textContent = S.heightOrder.length
    ? "Tallest → " + S.heightOrder.map((id) => kid(id)).filter(Boolean).map((k) => k.name).join(" · ") + " → shortest"
    : "";

  // Step 2: one kid at a time — tabs across the top, his 4 stations + attitude, then Next kid.
  const wrap = document.getElementById("evalKids");
  wrap.innerHTML = "";
  if (!S.roster.length) return renderResults();
  if (!(evalAt >= 0 && evalAt < S.roster.length)) evalAt = 0;
  const doneKid = (k) => { const p = picksFor(k.id); return STATIONS.some((st) => typeof p[st] === "number"); };
  const tabs = document.createElement("div");
  tabs.className = "ek-tabs";
  tabs.innerHTML = S.roster.map((k, i) => '<button type="button" class="ek-tab' + (i === evalAt ? " on" : "") + (doneKid(k) ? " done" : "") +
    '" data-at="' + i + '">#' + k.number + " " + esc(k.name) + (doneKid(k) ? " ✓" : "") + "</button>").join("");
  wrap.appendChild(tabs);
  const k = S.roster[evalAt];
  const picks = picksFor(k.id);
  const div = document.createElement("div");
  div.className = "eval-kid";
  let html = '<div class="ek-count">Kid ' + (evalAt + 1) + " of " + S.roster.length + " · " + S.roster.filter(doneKid).length + " done</div>" +
    '<div class="eval-kid-name">#' + k.number + " " + esc(k.name) + "</div>";
  for (const st of STATIONS) {
    html += '<div class="eval-station"><div class="eval-station-name">' + st.toUpperCase() + "</div>";
    SENTENCES[st].forEach((sn, i) => {
      html += '<button type="button" class="sentence' + (picks[st] === i ? " picked" : "") +
        '" data-kid="' + k.id + '" data-st="' + st + '" data-i="' + i + '">' + esc(sn) + "</button>";
    });
    html += '<button type="button" class="skip-link' + (picks[st] === null ? " picked" : "") +
      '" data-kid="' + k.id + '" data-st="' + st + '">Didn\'t see them here — skip</button></div>';
  }
  html += '<div class="eval-station"><div class="eval-station-name">ATTITUDE · ONE LINE</div><div class="att-chips">' +
    ATTITUDE_LINES.map((a) => '<button type="button" class="att-chip' + (k.attitude === a ? " picked" : "") + '" data-kid="' + k.id + '" data-att="' + esc(a) + '">' + esc(a) + "</button>").join("") +
    '</div><input class="att-own" type="text" maxlength="60" data-kid="' + k.id + '" placeholder="Or write your own line" value="' +
    (k.attitude && !ATTITUDE_LINES.includes(k.attitude) ? esc(k.attitude) : "") + '"></div>';
  html += evalAt < S.roster.length - 1
    ? '<button type="button" class="big-cta ek-next">Next kid: #' + S.roster[evalAt + 1].number + " " + esc(S.roster[evalAt + 1].name) + " →</button>"
    : '<p class="ek-last">That\'s everyone. Tap Place everyone below.</p>';
  div.innerHTML = html;
  wrap.appendChild(div);
  tabs.querySelectorAll(".ek-tab").forEach((t) => t.addEventListener("click", () => { evalAt = +t.dataset.at; renderEvaluator(); }));
  const nx = div.querySelector(".ek-next");
  if (nx) nx.addEventListener("click", () => { evalAt++; renderEvaluator(); document.getElementById("evalKids").scrollIntoView({ behavior: "smooth", block: "start" }); });
  wrap.querySelectorAll(".sentence").forEach((b) =>
    b.addEventListener("click", () => { picksFor(b.dataset.kid)[b.dataset.st] = Number(b.dataset.i); save(); renderEvaluator(); })
  );
  wrap.querySelectorAll(".att-chip").forEach((b) =>
    b.addEventListener("click", () => { const k = kid(b.dataset.kid); k.attitude = k.attitude === b.dataset.att ? "" : b.dataset.att; save(); renderEvaluator(); })
  );
  wrap.querySelectorAll(".att-own").forEach((inp) =>
    inp.addEventListener("change", () => { const k = kid(inp.dataset.kid); k.attitude = inp.value.trim(); save(); renderEvaluator(); })
  );
  wrap.querySelectorAll(".skip-link").forEach((b) =>
    b.addEventListener("click", () => { picksFor(b.dataset.kid)[b.dataset.st] = null; save(); renderEvaluator(); })
  );
  renderResults();
}

document.getElementById("heightReset").addEventListener("click", () => {
  S.heightOrder = []; save(); renderEvaluator();
});

document.getElementById("placeEveryone").addEventListener("click", () => {
  if (!S.roster.length) return;
  const n = S.roster.length;
  const inputs = S.roster.map((k) => {
    const hi = S.heightOrder.indexOf(k.id);
    return { id: k.id, picks: picksFor(k.id), heightRank: hi === -1 ? 0.5 : (n <= 1 ? 0.5 : hi / (n - 1)) };
  });
  const results = evaluateTeam(inputs);
  for (const r of results) {
    const k = kid(r.id);
    k.placement = { tryFirst: r.tryFirst, alsoTry: r.alsoTry, why: r.why, workOn: r.workOn };
    // Place on the court at the try-first spot (two per spot, side by side).
    const mates = S.roster.filter((x) => x.placement && x.placement.tryFirst === r.tryFirst);
    const idxAtSpot = mates.indexOf(k);
    const spot = SPOTS[r.tryFirst];
    k.court = { x: spot.x + (idxAtSpot === 0 ? -6 : 6), y: spot.y + (idxAtSpot === 0 ? 0 : 5) };
  }
  S.evalWrite = { state: "writing", via: "", team: "" };
  save();
  renderResults();
  renderCourt();
  renderRoster();
  document.getElementById("evalResults").scrollIntoView({ behavior: "smooth" });
  aiWriteEvaluation();
});

/* The AI writes the words; the placement itself stays CourtCoach's own
 * logic (evaluator.js), so it is the same every time for the same picks.
 * Only jersey numbers go to the AI — never names. */
async function aiWriteEvaluation() {
  const placed = S.roster.filter((k) => k.placement);
  const games = STATIONS.map((st) => st + ": " + GAMES[st].map((g) => g.name).join(", ")).join("; ");
  const tokOf = {};
  const lines = placed.map((k, idx) => {
    const tok = "P" + (idx + 1);
    tokOf[tok] = k;
    const pk = picksFor(k.id);
    const seen = STATIONS.map((st) => st + " — " + (pk[st] === null || pk[st] === undefined ? "not seen" : SENTENCES[st][pk[st]])).join("; ");
    const hi = S.heightOrder.indexOf(k.id);
    return tok + " (#" + k.number + "): placed at " + positionName(k.placement.tryFirst) +
      ". Height: " + (hi === -1 ? "not ranked" : (hi + 1) + " of " + placed.length + " (1 = tallest)") + ". Coach saw: " + seen +
      ". Attitude: " + (k.attitude || "no note") + ".";
  }).join("\n");
  const res = await askJSON(
    "I coach 9-year-old youth basketball. CourtCoach already placed each player (do NOT change positions). Write the words for each player, in a warm, plain coach voice.\n" +
    lines + "\n\nOur practice games — " + games + ".\n" +
    "JSON: {\"players\": [{\"id\": \"P1\", \"why\": one sentence why this spot fits, quoting what the coach saw, \"workOn\": one skill + the name of ONE game from our list to build it, \"tip\": one short line on how to coach their attitude (from the attitude note; if no note, how to keep them confident)}], " +
    "\"team\": two sentences on what this team needs most in practice}. Never rank kids against each other. Positions are try-first, never fixed. This answer may run longer than 150 words.",
    "default"
  );
  if (res && res.data && Array.isArray(res.data.players)) {
    const clip = (x, n) => String(x || "").replace(/\s+/g, " ").trim().slice(0, n);
    for (const p of res.data.players) {
      const k = tokOf[String(p.id || "").trim()] || placed.find((x) => String(x.number) === String(p.n || "").replace("#", ""));
      if (!k) continue;
      if (p.why) k.placement.why = clip(p.why, 260);
      if (p.workOn) k.placement.workOn = clip(p.workOn, 200);
      if (p.tip) k.placement.tip = clip(p.tip, 180);
    }
    S.evalWrite = { state: "done", via: res.via, team: clip(res.data.team, 360) };
  } else {
    S.evalWrite = { state: "done", via: "", team: "" };
  }
  save();
  renderResults();
}

function renderResults() {
  const wrap = document.getElementById("evalResults");
  const placed = S.roster.filter((k) => k.placement);
  if (!placed.length) { wrap.innerHTML = ""; return; }
  const W = S.evalWrite || {};
  const label = W.state === "writing" ? "Placed by CourtCoach logic · AI is writing the notes…"
    : W.via ? "Placed by CourtCoach logic · notes written by " + W.via
    : "Placed and written by CourtCoach logic (offline)";
  wrap.innerHTML = "<h2 class='section-title'>Placements — also on the Home court and each kid's card</h2>" +
    '<p class="via-tag eval-via">' + esc(label) + "</p>" +
    (W.team ? '<div class="result-card team-sum"><h3>What this team needs</h3><p class="result-why">' + esc(W.team) + "</p></div>" : "") +
    placed.map((k, n) =>
      '<div class="result-card gp-card"><div class="' + gpClass(S.roster.indexOf(k)) + '">' +
        gpHTML(n, "#" + k.number, positionName(k.placement.tryFirst), esc(k.name)) + "</div>" +
      '<p class="result-why">' + esc(k.placement.why) + "</p>" +
      '<p class="result-work">Working on: ' + esc(k.placement.workOn) + "</p>" +
      (k.attitude ? '<p class="result-att">Attitude: ' + esc(k.attitude) + (k.placement.tip ? " — " + esc(k.placement.tip) : "") + "</p>" : "") +
      "</div>"
    ).join("");
  gpWatch(wrap);
}

/* ---------- Home court ---------- */
function defaultCourtPos(i) {
  const spots = [[26, 22], [50, 30], [74, 22], [24, 56], [50, 60], [76, 56], [30, 84], [55, 86], [78, 82]];
  const [x, y] = spots[i % spots.length];
  return { x, y }; // the court reads k.court.x / k.court.y
}

function renderCourt() {
  const spotsEl = document.getElementById("courtSpots");
  spotsEl.innerHTML = "";
  for (const n of [1, 2, 3, 4, 5]) {
    const s = document.createElement("div");
    s.className = "spot";
    s.style.left = SPOTS[n].x + "%";
    s.style.top = SPOTS[n].y + "%";
    spotsEl.appendChild(s);
  }
  const wrap = document.getElementById("courtTokens");
  wrap.innerHTML = "";
  S.roster.forEach((k, i) => {
    if (!k.court || Array.isArray(k.court)) k.court = defaultCourtPos(i);
    const t = document.createElement("div");
    t.className = "token";
    t.style.left = k.court.x + "%";
    t.style.top = k.court.y + "%";
    t.innerHTML = '<div class="token-disc">' + k.number + '</div><span class="token-name">' + esc(k.name) + "</span>";
    attachTokenDrag(t, k);
    wrap.appendChild(t);
  });
  const pl = document.getElementById("courtPlayers");
  if (pl) {
    pl.innerHTML = S.roster.map((k, n) => '<button type="button" class="' + gpClass(n) + '" data-kid="' + k.id + '">' +
      gpHTML(n, "#" + k.number, esc(k.name), k.placement ? positionName(k.placement.tryFirst) : "Tap to open card") + "</button>").join("");
    pl.querySelectorAll("[data-kid]").forEach((b) => b.addEventListener("click", () => openCard(b.dataset.kid)));
    gpWatch(pl);
  }
}

function attachTokenDrag(el, k) {
  let startX, startY, origX, origY, moved = false, pid = null;
  el.addEventListener("pointerdown", (e) => {
    pid = e.pointerId; el.setPointerCapture(pid);
    startX = e.clientX; startY = e.clientY; origX = k.court.x; origY = k.court.y; moved = false;
    el.classList.add("dragging");
  });
  el.addEventListener("pointermove", (e) => {
    if (pid === null || e.pointerId !== pid) return;
    const court = document.getElementById("court").getBoundingClientRect();
    const dx = ((e.clientX - startX) / court.width) * 100;
    const dy = ((e.clientY - startY) / court.height) * 100;
    if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 6) moved = true;
    k.court.x = Math.min(95, Math.max(5, origX + dx));
    k.court.y = Math.min(94, Math.max(6, origY + dy));
    el.style.left = k.court.x + "%";
    el.style.top = k.court.y + "%";
  });
  const end = (e) => {
    if (pid === null || e.pointerId !== pid) return;
    pid = null; el.classList.remove("dragging");
    if (!moved) openCard(k.id); else save();
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}

/* ---------- Player card ---------- */
function openCard(id) {
  const k = kid(id);
  if (!k) return;
  const body = document.getElementById("cardBody");
  const pos = k.placement
    ? '<div class="card-field"><label>POSITION</label><p><b>' + positionName(k.placement.tryFirst) + '</b></p></div>' +
      '<div class="card-field"><label>WHY</label><p>' + esc(k.placement.why) + '</p></div>' +
      '<div class="card-field"><label>WORKING ON</label><p>' + esc(k.placement.workOn) + "</p></div>" +
      (k.placement.tip ? '<div class="card-field"><label>COACHING ATTITUDE</label><p>' + esc(k.placement.tip) + "</p></div>" : "")
    : '<div class="card-field"><label>POSITION</label><p>No position yet</p></div>';
  body.innerHTML =
    '<div class="sheet-head"><h3>#' + k.number + " " + esc(k.name) + '</h3><button class="round-btn dark" data-close type="button">✕</button></div>' +
    pos +
    '<div class="card-field"><label>NAME</label><input id="cardName" type="text" value="' + esc(k.name) + '"></div>' +
    '<div class="card-field"><label>JERSEY #</label><input id="cardNumber" type="number" min="0" max="99" value="' + k.number + '"></div>' +
    '<div class="card-field"><label>ATTITUDE · ONE LINE</label><input id="cardAtt" type="text" maxlength="60" value="' + esc(k.attitude || "") + '" placeholder="e.g. Cheers for teammates"></div>' +
    '<div class="card-field"><label>COACH NOTE</label><textarea id="cardNote" rows="2" placeholder="Anything to remember about this kid">' + esc(k.note || "") + "</textarea></div>" +
    '<div class="card-actions"><button class="add-btn" id="cardSave" type="button">Save</button>' +
    '<button class="ghost-btn" id="cardRemove" type="button">Remove from roster</button></div>';
  showSheet("cardModal");
  body.querySelector("[data-close]").addEventListener("click", () => hideSheet("cardModal"));
  document.getElementById("cardSave").addEventListener("click", () => {
    k.name = document.getElementById("cardName").value.trim() || k.name;
    const num = parseInt(document.getElementById("cardNumber").value, 10);
    if (!Number.isNaN(num)) k.number = num;
    k.note = document.getElementById("cardNote").value;
    k.attitude = document.getElementById("cardAtt").value.trim();
    save(); hideSheet("cardModal"); renderAll();
  });
  document.getElementById("cardRemove").addEventListener("click", () => {
    removeKid(id); hideSheet("cardModal");
  });
}

function showSheet(id) { document.getElementById(id).classList.remove("hidden"); }
function hideSheet(id) { document.getElementById(id).classList.add("hidden"); }
document.querySelectorAll(".sheet").forEach((sh) =>
  sh.addEventListener("click", (e) => { if (e.target === sh) sh.classList.add("hidden"); })
);

/* ---------- Practice: call-outs, stations, drills ---------- */
let openCallout = null;
function renderCallouts() {
  const w = document.getElementById("calloutWords");
  w.innerHTML = "";
  for (const c of CALLOUTS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "callout-word" + (openCallout === c.word ? " open" : "");
    b.textContent = c.word;
    b.addEventListener("click", () => {
      openCallout = openCallout === c.word ? null : c.word;
      const m = document.getElementById("calloutMeaning");
      if (openCallout) { m.textContent = c.word + " — " + c.meaning; m.classList.remove("hidden"); }
      else m.classList.add("hidden");
      renderCallouts();
    });
    w.appendChild(b);
  }
}

/* The drawer's library: every game, classic and station drill. */
function allDrillsFlat() {
  const flat = [];
  if (typeof PLIB !== "undefined") for (const k in PLIB) if (PLIB[k].cat !== "water" && PLIB[k].cat !== "huddle") flat.push(PLIB[k]);
  for (const st of STATIONS) for (const d of DRILLS[st]) flat.push({ ...d, station: st });
  flat.push({ ...FINAL_BLOCK, station: "Game" });
  return flat;
}

/* ---------- Timer (docked + full screen) ----------
 * Clock-based: counts down to an end time, so it stays right when the
 * phone sleeps or the tab is in the background. Speaks each block, calls
 * "30 seconds", beeps at zero and (in a practice) moves on by itself.
 * Keeps the screen awake while a practice is running. */
const timer = { drill: null, totalSec: 0, leftSec: 0, running: false, int: null,
  endAt: 0, queue: [], idx: 0, auto: false, cue30: false, move: -1, advanceAt: 0 };

function fmt(sec) {
  sec = Math.max(0, Math.round(sec));
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}

/* Voice + beep. Speech is first started inside the Start tap, which is
 * what iPhone needs before it lets a page talk later. */
let actx = null;
function audioUnlock() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch (e) { actx = null; }
}
function beep() {
  if (!actx) return;
  try {
    const t0 = actx.currentTime;
    [0, 0.28, 0.56].forEach((d, n) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "square"; o.frequency.value = n === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (n === 2 ? 0.5 : 0.2));
      o.connect(g); g.connect(actx.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.55);
    });
  } catch (e) {}
}
function say(text) {
  if (S.voiceOff || !("speechSynthesis" in window) || AB.state === "playing") return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = abPickVoice();
    if (v) u.voice = v;
    u.rate = 1.02;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    speechSynthesis.resume();
  } catch (e) {}
}

/* Screen Wake Lock — the browser drops it when the page is hidden, so it
 * is asked for again when the page comes back. */
let wakeLock = null;
async function wakeOn() {
  try {
    if (!("wakeLock" in navigator) || wakeLock || document.visibilityState !== "visible") return;
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = null; paintAwake(); });
  } catch (e) { wakeLock = null; }
  paintAwake();
}
function wakeOff() { try { if (wakeLock) wakeLock.release(); } catch (e) {} wakeLock = null; paintAwake(); }
function paintAwake() {
  const el = document.getElementById("timerAwake");
  if (!el) return;
  el.textContent = !("wakeLock" in navigator)
    ? "This browser can't keep the screen on — set Auto-Lock to Never during practice."
    : wakeLock ? "Screen stays on during practice" : "";
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && timer.drill && (timer.running || timer.advanceAt)) wakeOn();
});

function startDrill(drill, queue, opts) {
  let q = queue || allDrillsFlat();
  let i = q.findIndex((d) => d.name === drill.name);
  if (i < 0) { q = [drill]; i = 0; }
  timer.queue = q;
  timer.auto = !!(opts && opts.auto);
  audioUnlock();
  loadDrill(i);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function loadDrill(i) {
  const d = timer.queue[i];
  if (!d) return;
  timer.idx = i; timer.drill = d;
  timer.totalSec = d.minutes * 60; timer.leftSec = timer.totalSec;
  timer.endAt = Date.now() + timer.totalSec * 1000;
  timer.running = true; timer.cue30 = timer.totalSec <= 45; timer.cue60 = timer.totalSec <= 90; timer.move = -1; timer.advanceAt = 0;
  say((timer.auto ? "Phase " + (i + 1) + ". " : "") + d.name + ". " + (!d.moves && d.cue ? d.cue + "." : ""));
  if (timer.auto) logPhase(d.name, timer.queue.length);
  saveRun();
  renderDock();
  tickStart();
  if (!document.getElementById("timerScreen").classList.contains("hidden")) openTimer();
  if (typeof renderPractice === "function" && document.getElementById("planList")) renderPractice();
  wakeOn();
}

/* Practice log — what was run today, for the podcast's recap. */
function logPhase(name, total) {
  const today = new Date().toDateString();
  S.log = S.log || [];
  let e = S.log.find((l) => l.date === today);
  if (!e) { e = { date: today, mission: typeof missionName === "function" ? missionName() : "practice", done: [], total, startAt: Date.now() }; S.log.push(e); }
  e.total = total;
  if (!e.done.includes(name)) e.done.push(name);
  if (S.log.length > 30) S.log = S.log.slice(-30);
  save();
}

/* Flighty-style status: where practice should be vs. where it is. */
function todayLog() { const t = new Date().toDateString(); return (S.log || []).find((l) => l.date === t) || null; }
function practicePos() {
  // minutes into the mission, by the plan (phase starts + time used in this phase)
  if (!timer.drill || !timer.auto) return null;
  let m = 0;
  for (let i = 0; i < timer.idx; i++) m += timer.queue[i].minutes;
  return m + (timer.totalSec - timer.leftSec) / 60;
}
function practiceStatus() {
  const pos = practicePos(), lg = todayLog();
  if (pos === null) return lg && lg.done.length >= lg.total ? { cls: "done", label: "Practice done" } : { cls: "ready", label: "Ready" };
  if (!timer.running && timer.leftSec <= 0 && timer.idx === timer.queue.length - 1) return { cls: "done", label: "Practice done" };
  if (!lg || !lg.startAt) return { cls: "on", label: "On schedule" };
  const over = Math.round((Date.now() - lg.startAt) / 60000 - pos);
  if (over >= 2) return { cls: "late", label: "Running " + over + " min over", over };
  return { cls: "on", label: "On schedule" };
}
function clockAt(ms) { return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }

function finishDrill() {
  timer.running = false;
  beep();
  try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (e) {}
  const nxt = timer.queue[timer.idx + 1];
  if (timer.auto && nxt) {
    say("Time! Phase " + (timer.idx + 2) + ": " + nxt.name + ".");
    timer.advanceAt = Date.now() + 6000;
    saveRun();
  } else {
    say(timer.auto ? "That's practice. Great work, everybody." : "Time!");
    if (timer.auto) { wakeOff(); clearRun(); }
  }
}

function tick() {
  if (timer.running) {
    timer.leftSec = Math.max(0, (timer.endAt - Date.now()) / 1000);
    const d = timer.drill;
    if (d.moves && d.moves.length) {
      const per = timer.totalSec / d.moves.length;
      const m = Math.min(d.moves.length - 1, Math.floor((timer.totalSec - timer.leftSec) / per));
      if (m !== timer.move) {
        timer.move = m;
        if (m > 0 || timer.leftSec < timer.totalSec - 2) say(d.moves[m].name + ". " + d.moves[m].cue + ".");
        else setTimeout(() => say(d.moves[0].name + ". " + d.moves[0].cue + "."), 1600);
      }
    }
    if (!timer.cue60 && timer.leftSec <= 60) {
      timer.cue60 = true;
      const nx = timer.queue[timer.idx + 1];
      if (nx && timer.auto) say("One minute. Next up: " + nx.name + (nx.equipment ? ". You need: " + nx.equipment : "") + ".");
    }
    if (!timer.cue30 && timer.leftSec <= 30) { timer.cue30 = true; say("30 seconds."); }
    if (timer.leftSec <= 0) finishDrill();
  }
  if (timer.advanceAt && Date.now() >= timer.advanceAt) { timer.advanceAt = 0; stepDrill(1); return; }
  paintTimer();
}

function tickStart() {
  clearInterval(timer.int);
  timer.int = setInterval(tick, 250);
  paintTimer();
}

let lastClock = "";
function paintTimer() {
  const txt = fmt(Math.ceil(timer.leftSec - 0.05));
  if (txt !== lastClock) {
    lastClock = txt;
    const dockClock = document.getElementById("dockClock");
    if (dockClock) dockClock.textContent = txt;
    document.getElementById("timerClock").textContent = txt;
    document.getElementById("guideClock").textContent = txt;
  }
  paintRoute();
  const bar = document.getElementById("courtBarFill");
  if (bar && timer.totalSec) bar.style.width = (100 * Math.min(1, Math.max(0, 1 - timer.leftSec / timer.totalSec))).toFixed(1) + "%";
  const pause = document.getElementById("timerPause");
  const want = timer.running ? "Pause" : timer.advanceAt ? "Stay here" : timer.leftSec <= 0 ? "Next" : "Resume";
  if (pause.textContent !== want) pause.textContent = want;
  const d = timer.drill;
  const cue = document.getElementById("timerCue");
  let c = "";
  if (d) {
    if (d.moves && timer.move >= 0) c = (timer.move + 1) + "/" + d.moves.length + " · " + d.moves[timer.move].name + " — " + d.moves[timer.move].cue;
    else if (d.cue) c = "“" + d.cue + "”";
  }
  if (cue.textContent !== c) cue.textContent = c;
  if (timer.advanceAt) {
    const s = Math.max(0, Math.ceil((timer.advanceAt - Date.now()) / 1000));
    document.getElementById("timerNext").textContent = "Phase " + (timer.idx + 2) + " in " + s + " · " + timer.queue[timer.idx + 1].name + " · tap Stay here to hold";
  } else if (d && document.getElementById("timerNext").dataset.idx !== String(timer.idx) + timer.running) {
    paintNext();
  }
}
/* The route: every phase as a stop on one line, the ball gliding along
 * it like Flighty's plane between airports. */
function paintRoute() {
  const el = document.getElementById("timerRoute");
  if (!el || !timer.drill) return;
  const q = timer.queue, total = q.reduce((a, d) => a + d.minutes, 0) || 1;
  if (el.dataset.k !== q.length + ":" + total) {
    el.dataset.k = q.length + ":" + total;
    let acc = 0, h = '<div class="rt-line"><i class="rt-fill"></i></div>';
    q.forEach((d, n) => { h += '<span class="rt-stop" style="left:' + (100 * acc / total) + '%"></span>'; acc += d.minutes; });
    el.innerHTML = h + '<span class="rt-stop end" style="left:100%"></span><span class="rt-ball"></span>';
  }
  let before = 0;
  for (let n = 0; n < timer.idx; n++) before += q[n].minutes;
  const f = Math.min(1, (before + (timer.totalSec - timer.leftSec) / 60) / total);
  el.querySelector(".rt-fill").style.width = (100 * f) + "%";
  el.querySelector(".rt-ball").style.left = (100 * f) + "%";
  el.querySelectorAll(".rt-stop").forEach((s, n) => s.classList.toggle("past", n <= timer.idx));
  const st = document.getElementById("timerStatus");
  if (st) {
    const ps = timer.auto ? practiceStatus() : { cls: "on", label: timer.running ? "Running" : "Paused" };
    const lg = todayLog();
    const end = timer.auto && lg && lg.startAt ? " · ends " + clockAt(lg.startAt + (total + (ps.over || 0)) * 60000) : "";
    const t = ps.label + end;
    if (st.textContent !== t) { st.textContent = t; st.className = "status-pill " + ps.cls; }
  }
}

/* Dropdown: every phase in today's plan, pick one to jump straight to it. */
function paintPick() {
  const sel = document.getElementById("timerPick");
  if (!sel) return;
  let t = 0;
  sel.innerHTML = timer.queue.map((d, i) => {
    const o = '<option value="' + i + '"' + (i === timer.idx ? " selected" : "") + ">" +
      (i + 1) + ". " + esc(d.name) + " · " + d.minutes + " min" + "</option>";
    t += d.minutes; return o;
  }).join("");
}
document.getElementById("timerPick").addEventListener("change", (e) => {
  const i = Number(e.target.value);
  audioUnlock();
  if (i !== timer.idx && timer.queue[i]) { loadDrill(i); openTimer(); }
});

function paintSwap() {
  const wrap = document.getElementById("timerSwapWrap"), sel = document.getElementById("timerSwap");
  const key = timer.auto && S.plan && S.plan.blocks[timer.idx] && S.plan.blocks[timer.idx].key;
  const ok = key && typeof isSwappable === "function" && isSwappable(key);
  wrap.classList.toggle("hidden", !ok);
  if (ok) sel.innerHTML = drillOptionsHTML(key);
}
document.getElementById("timerSwap").addEventListener("change", (e) => { audioUnlock(); setBlockKey(timer.idx, e.target.value); });

function paintNext() {
  const el = document.getElementById("timerNext");
  const nxt = timer.queue[timer.idx + 1];
  el.dataset.idx = String(timer.idx) + timer.running;
  if (!nxt) { el.innerHTML = timer.auto ? '<div class="un-k">Last phase</div><div class="un-name">Then practice is done</div>' : ""; return; }
  const setup = nxt.run ? (nxt.run.match(/[^.!?]+[.!?]+/g) || [nxt.run]).slice(0, 2).join(" ").trim() : "";
  el.innerHTML =
    '<div class="un-k">Up next' + (timer.auto ? " · Phase " + (timer.idx + 2) : "") + " · " + nxt.minutes + ' min</div>' +
    '<div class="un-name">' + esc(nxt.name) + "</div>" +
    (setup ? '<div class="un-row"><b>Set up</b>' + esc(setup) + "</div>" : "") +
    (nxt.equipment ? '<div class="un-row"><b>You need</b>' + esc(nxt.equipment) + "</div>" : "");
}

function renderDock() {
  const z = document.getElementById("dockZone");
  if (!timer.drill) { z.innerHTML = ""; return; }
  z.innerHTML =
    '<div class="docked-timer" id="dockedTimer">' +
    '<div class="docked-info"><div class="docked-name">' + esc(timer.drill.name) + '</div>' +
    '<div class="docked-sub">Tap or pull down for the full timer</div></div>' +
    '<div class="docked-clock" id="dockClock">' + fmt(Math.ceil(timer.leftSec)) + '</div>' +
    '<div class="docked-caret">⌄</div></div>';
  const el = document.getElementById("dockedTimer");
  // Pull down on the docked timer = expand. The drag belongs to the timer
  // itself; nothing else on Practice closes or moves from this gesture.
  let pid = null, startY = 0;
  el.addEventListener("pointerdown", (e) => { pid = e.pointerId; startY = e.clientY; el.setPointerCapture(pid); });
  el.addEventListener("pointermove", (e) => {
    if (pid === null || e.pointerId !== pid) return;
    if (e.clientY - startY > 48) { pid = null; openTimer(); }
  });
  const end = (e) => {
    if (pid === null || e.pointerId !== pid) return;
    const dy = e.clientY - startY;
    pid = null;
    if (dy <= 48 && dy > -10) openTimer(); // a tap also expands
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", () => { pid = null; });
}

function drillIndex() { return timer.drill ? timer.idx : -1; }

function openTimer() {
  if (!timer.drill) return;
  const n = timer.queue.length;
  document.getElementById("timerDrillKicker").textContent =
    (timer.auto ? "PHASE " : "DRILL ") + (timer.idx + 1) + " OF " + n + " · " + (timer.drill.station || "").toUpperCase();
  document.getElementById("timerDrillName").textContent = timer.drill.name;
  paintNext();
  paintPick();
  paintSwap();
  paintToggles();
  paintAwake();
  document.getElementById("timerScreen").classList.remove("hidden");
  paintTimer();
}
document.getElementById("timerClose").addEventListener("click", () =>
  document.getElementById("timerScreen").classList.add("hidden"));
document.getElementById("timerPause").addEventListener("click", () => {
  audioUnlock();
  if (timer.advanceAt) { timer.advanceAt = 0; paintNext(); paintTimer(); return; } // stay on this block
  if (timer.running) { timer.leftSec = Math.max(0, (timer.endAt - Date.now()) / 1000); timer.running = false; }
  else if (timer.leftSec > 0) { timer.endAt = Date.now() + timer.leftSec * 1000; timer.running = true; wakeOn(); }
  else { stepDrill(1); return; }
  saveRun();
  paintTimer();
});
document.getElementById("timerBack").addEventListener("click", () => { audioUnlock(); stepDrill(-1); });
document.getElementById("timerNextBtn").addEventListener("click", () => { audioUnlock(); stepDrill(1); });
/* The running practice is saved, so a reload (or iPhone closing the app in
 * the background) picks up at the right phase with the right time left. */
function saveRun() {
  if (!timer.drill || !timer.auto) return clearRun();
  S.run = { date: new Date().toDateString(), idx: timer.idx, endAt: timer.endAt, running: timer.running,
    leftSec: timer.running ? null : timer.leftSec, advanceAt: timer.advanceAt || 0 };
  save();
}
function clearRun() { if (S.run) { delete S.run; save(); } }
function restoreRun() {
  const r = S.run;
  if (!r || r.date !== new Date().toDateString() || typeof planItems !== "function") return clearRun();
  const items = planItems();
  let idx = r.idx;
  if (!items[idx]) return clearRun();
  const now = Date.now();
  timer.queue = items; timer.auto = true;
  if (!r.running && !r.advanceAt) { // paused: same phase, same time left
    timer.idx = idx; timer.drill = items[idx]; timer.totalSec = items[idx].minutes * 60;
    timer.leftSec = r.leftSec || 0; timer.running = false;
  } else {
    // still running: walk forward through the phases that finished meanwhile
    let end = r.endAt;
    if (r.advanceAt) { idx++; if (!items[idx]) return clearRun(); end = r.advanceAt + items[idx].minutes * 60000; }
    while (now >= end + 6000 && items[idx + 1]) { idx++; end += 6000 + items[idx].minutes * 60000; }
    if (now >= end && !items[idx + 1]) return clearRun(); // the whole practice is over
    timer.idx = idx; timer.drill = items[idx]; timer.totalSec = items[idx].minutes * 60;
    timer.endAt = end; timer.leftSec = Math.max(0, (end - now) / 1000); timer.running = true;
  }
  timer.cue30 = timer.leftSec <= 30; timer.cue60 = timer.leftSec <= 60; timer.advanceAt = 0;
  const d = timer.drill;
  timer.move = d.moves && d.moves.length ? Math.min(d.moves.length - 1, Math.floor((timer.totalSec - timer.leftSec) / (timer.totalSec / d.moves.length))) : -1;
  saveRun();
  renderDock(); tickStart();
  document.getElementById("timerScreen").classList.remove("hidden");
  openTimer();
}

/* End practice: two taps, so a bumped phone never ends it by accident. */
let endArm = 0;
function endPractice() {
  clearInterval(timer.int);
  timer.running = false; timer.advanceAt = 0; timer.drill = null; timer.queue = []; timer.idx = 0; timer.auto = false;
  try { speechSynthesis.cancel(); } catch (e) {}
  wakeOff(); clearRun();
  document.getElementById("timerScreen").classList.add("hidden");
  renderDock();
  if (typeof renderPractice === "function") renderPractice();
}
document.getElementById("timerEnd").addEventListener("click", (e) => {
  const b = e.currentTarget;
  if (Date.now() < endArm) { endArm = 0; b.textContent = "End practice"; endPractice(); return; }
  endArm = Date.now() + 3000; b.textContent = "Tap again to end";
  setTimeout(() => { if (Date.now() >= endArm) b.textContent = "End practice"; }, 3100);
});

function stepDrill(dir) {
  const i = timer.idx + dir;
  if (!timer.queue[i]) return;
  loadDrill(i);
  openTimer();
}

/* Voice on/off + Court mode (huge digits you can read across the gym). */
function paintToggles() {
  const v = document.getElementById("voiceToggle"), c = document.getElementById("courtToggle");
  v.textContent = S.voiceOff ? "Voice off" : "Voice on";
  v.setAttribute("aria-pressed", String(!S.voiceOff));
  c.setAttribute("aria-pressed", String(!!S.courtMode));
  c.textContent = S.courtMode ? "Court mode on" : "Court mode";
  document.getElementById("timerScreen").classList.toggle("court-mode", !!S.courtMode);
}
document.getElementById("voiceToggle").addEventListener("click", () => {
  S.voiceOff = !S.voiceOff; save(); paintToggles();
  if (!S.voiceOff) say("Voice on.");
});
document.getElementById("courtToggle").addEventListener("click", () => { S.courtMode = !S.courtMode; save(); paintToggles(); });

/* Coach guide — a clean takeover of the timer screen, never a sheet over the digits. */
document.getElementById("guideOpen").addEventListener("click", () => {
  if (!timer.drill) return;
  const d = timer.drill;
  document.getElementById("guideName").textContent = d.name;
  document.getElementById("guideBody").innerHTML =
    (d.diagram ? '<div class="blk-diagram" id="guideDiagram"></div>' : "") +
    (d.cue ? '<div class="guide-sec"><h4>THE CUE</h4><p>“' + esc(d.cue) + '”</p></div>' : "") +
    (d.levels ? '<div class="guide-sec"><h4>LEVELS</h4><ol>' + d.levels.map((p) => "<li>" + esc(p) + "</li>").join("") + "</ol></div>" : "") +
    (d.points && d.points.length ? '<div class="guide-sec"><h4>COACHING POINTS</h4><ol>' + d.points.map((p) => "<li>" + esc(p) + "</li>").join("") + "</ol></div>" : "") +
    '<div class="guide-sec"><h4>HOW TO RUN</h4><p>' + esc(d.run) + "</p></div>" +
    (d.equipment ? '<div class="guide-sec"><h4>EQUIPMENT</h4><p>' + esc(d.equipment) + "</p></div>" : "") +
    '<div class="guide-sec"><h4>TIME</h4><p>' + d.minutes + " minutes</p></div>";
  document.getElementById("timerScreen").classList.add("hidden");
  document.getElementById("guideScreen").classList.remove("hidden");
  if (d.diagram) drawDiagram(document.getElementById("guideDiagram"), d.diagram);
  paintTimer();
});
document.getElementById("guideBack").addEventListener("click", () => {
  document.getElementById("guideScreen").classList.add("hidden");
  document.getElementById("timerScreen").classList.remove("hidden");
});


/* ---------- Roster (on the merged Evaluator page) ---------- */
function renderRoster() {
  const list = document.getElementById("rosterList");
  list.innerHTML = "";
  if (!S.roster.length) {
    list.innerHTML = '<p class="empty-line">No kids yet — add your first player below.</p>';
    return;
  }
  for (const k of S.roster) {
    const row = document.createElement("div");
    const n = S.roster.indexOf(k);
    row.className = gpClass(n) + " gp-row";
    row.setAttribute("role", "button"); row.tabIndex = 0;
    row.innerHTML = gpHTML(n, "#" + k.number, esc(k.name), k.placement ? positionName(k.placement.tryFirst) : "No position yet");
    const x = document.createElement("button");
    x.type = "button"; x.className = "gp-x"; x.textContent = "✕";
    x.setAttribute("aria-label", "Remove " + k.name + " from the roster");
    x.addEventListener("click", (e) => { e.stopPropagation(); removeKid(k.id); });
    row.appendChild(x);
    row.addEventListener("click", () => openCard(k.id));
    row.addEventListener("keydown", (e) => { if (e.key === "Enter") openCard(k.id); });
    list.appendChild(row);
  }
  gpWatch(list);
}

function removeKid(id) {
  S.roster = S.roster.filter((k) => k.id !== id);
  delete S.evalPicks[id];
  S.heightOrder = S.heightOrder.filter((h) => h !== id);
  save(); renderAll();
}

document.getElementById("addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("addName").value.trim();
  const num = parseInt(document.getElementById("addNumber").value, 10);
  if (!name) return;
  const k = { id: uid(), name, number: Number.isNaN(num) ? 0 : num, note: "", placement: null, court: null };
  S.roster.push(k);
  k.court = defaultCourtPos(S.roster.length - 1);
  document.getElementById("addName").value = "";
  document.getElementById("addNumber").value = "";
  save(); renderAll();
});

/* No made-up kids: the app starts empty and asks for the team first. */
function isSampleTeam() { return !S.roster.length; } // no kids yet: the app asks for the team first
function paintSample() {
  const box = document.getElementById("sampleBox");
  if (box) box.classList.toggle("hidden", !isSampleTeam());
  const step = box && box.closest(".eval-step");
  if (step) step.classList.toggle("no-team", isSampleTeam());
}
/* Set up my team: one box, one kid per line ("Noah 4"), Save replaces the roster. */
function openTeamSetup() {
  const body = document.getElementById("infoBody");
  const rowHTML = (k) => '<div class="tg-row"' + (k && k.id ? ' data-id="' + k.id + '"' : "") + '>' +
    '<input class="tg-name" type="text" autocomplete="off" autocapitalize="words" placeholder="Name" value="' + (k ? esc(k.name) : "") + '">' +
    '<input class="tg-num" type="text" inputmode="numeric" maxlength="2" placeholder="#" value="' + (k && k.number ? k.number : "") + '">' +
    '<button class="tg-del" type="button" aria-label="Remove row">✕</button></div>';
  const start = S.roster.slice();
  while (start.length < 10) start.push(null);
  body.innerHTML = '<div class="sheet-head"><h3>Add my team</h3><button class="round-btn dark" data-close type="button">✕</button></div>' +
    '<div class="tg"><div class="tg-head"><span>Name</span><span>#</span><span></span></div>' +
    '<div class="tg-rows" id="tgRows">' + start.map(rowHTML).join("") + '</div></div>' +
    '<button class="tg-add" id="tgAdd" type="button">+ Add a row</button>' +
    '<p class="setup-err hidden" id="setupErr"></p>' +
    '<button class="big-cta" id="setupSave" type="button">Save team</button>';
  const rows = body.querySelector("#tgRows");
  const addRow = () => { rows.insertAdjacentHTML("beforeend", rowHTML(null)); return rows.lastElementChild; };
  body.querySelector("[data-close]").addEventListener("click", () => hideSheet("infoModal"));
  body.querySelector("#tgAdd").addEventListener("click", () => addRow().querySelector(".tg-name").focus());
  rows.addEventListener("click", (e) => {
    const del = e.target.closest(".tg-del"); if (!del) return;
    const r = del.closest(".tg-row");
    if (rows.children.length > 1) r.remove(); else r.querySelectorAll("input").forEach((i) => { i.value = ""; });
  });
  rows.addEventListener("input", (e) => {
    if (e.target.classList.contains("tg-num")) e.target.value = e.target.value.replace(/\D/g, "").slice(0, 2);
    if (e.target.closest(".tg-row") === rows.lastElementChild && e.target.value) addRow();
  });
  rows.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const ins = [...rows.querySelectorAll("input")];
    const nx = ins[ins.indexOf(e.target) + 1] || addRow().querySelector(".tg-name");
    nx.focus();
  });
  body.querySelector("#setupSave").addEventListener("click", () => {
    const kids = [...rows.children].map((r) => ({
      id: r.dataset.id, name: r.querySelector(".tg-name").value.trim(), number: +r.querySelector(".tg-num").value || 0,
    })).filter((k) => k.name);
    const err = body.querySelector("#setupErr");
    if (!kids.length) { err.textContent = "Add at least one kid."; err.classList.remove("hidden"); return; }
    const old = {}; S.roster.forEach((k) => { old[k.id] = k; });
    S.roster = kids.map((k, i) => k.id && old[k.id]
      ? Object.assign(old[k.id], { name: k.name, number: k.number })
      : { id: uid(), name: k.name, number: k.number, note: "", placement: null, court: defaultCourtPos(i) });
    const keep = new Set(S.roster.map((k) => k.id));
    Object.keys(S.evalPicks || {}).forEach((id) => { if (!keep.has(id)) delete S.evalPicks[id]; });
    S.heightOrder = (S.heightOrder || []).filter((id) => keep.has(id));
    save(); hideSheet("infoModal"); renderAll();
  });
  showSheet("infoModal");
  setTimeout(() => rows.querySelector(".tg-name").focus(), 300);
}
document.getElementById("setupTeam").addEventListener("click", openTeamSetup);

function shareCode() {
  // Stable 6-letter code from the roster, like the hosted app's parent or guardian share.
  let h = 0;
  const s = S.roster.map((k) => k.name + k.number).join("|") || "courtcoach";
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  let out = "";
  for (let i = 0; i < 6; i++) { out += "ABCDEFGHJKMNPQRSTUVWXYZ"[(h >>> (i * 4)) % 23]; }
  return out;
}

document.getElementById("parentViewBtn").addEventListener("click", () => {
  const body = document.getElementById("infoBody");
  const lines = S.roster.length
    ? S.roster.map((k) => '<div class="info-row"><span>#' + k.number + " " + esc(k.name) + "</span><b>" +
        (k.placement ? positionName(k.placement.tryFirst) : "—") + "</b></div>").join("")
    : '<p class="empty-line">No kids on the roster yet.</p>';
  body.innerHTML = '<div class="sheet-head"><h3>' + esc(S.teamName || "Parent or guardian view") + '</h3><button class="round-btn dark" data-close type="button">✕</button></div>' +
    '<p class="step-sub">What parents and guardians see: who is trying which spot first. Every kid rotates through every spot over the season.</p>' + lines;
  showSheet("infoModal");
  body.querySelector("[data-close]").addEventListener("click", () => hideSheet("infoModal"));
});

/* ---------- Team settings: name, colour, share code, rules, backup ---------- */
const TEAM_COLORS = [["Red", "#ff2d3d"], ["Royal", "#3d7bff"], ["Green", "#1fbf6a"], ["Gold", "#f5b82e"], ["Orange", "#ff7a1a"], ["Purple", "#9b5cff"]];
function applyTeamColor() {
  const c = S.teamColor || "#ff2d3d";
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  const st = document.documentElement.style;
  st.setProperty("--red", c);
  st.setProperty("--red-soft", "rgba(" + r + "," + g + "," + b + ",.18)");
  st.setProperty("--red-glow", "rgba(" + r + "," + g + "," + b + ",.45)");
}
applyTeamColor();

function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "CourtCoach", version: 1, saved: new Date().toISOString(), state: S }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "courtcoach-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importBackup(file, msgEl) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result);
      const st = j && j.state ? j.state : j;
      if (!st || !Array.isArray(st.roster)) throw new Error("not a CourtCoach backup");
      S = { ...defaultState(), ...st };
      save(); applyTeamColor(); renderAll();
      msgEl.textContent = "Restored " + S.roster.length + " kids from the backup.";
    } catch (e) { msgEl.textContent = "That file isn't a CourtCoach backup — nothing changed."; }
  };
  rd.readAsText(file);
}

function parentSummaryText() {
  const title = (S.teamName || "Our Team") + " — Positions (try-first spots, everyone rotates)";
  if (!S.roster.length) return title + "\nNo players added yet.";
  const lines = S.roster.map((k) => "#" + k.number + " " + k.name + ": " +
    (k.placement ? positionName(k.placement.tryFirst) : "Position TBD"));
  return title + "\n" + lines.join("\n");
}

function openTeamSettings() {
  const body = document.getElementById("infoBody");
  const cfg = typeof CCAI !== "undefined" && CCAI.getConfig ? CCAI.getConfig() : { provider: "gemini", apiKey: "", model: "", endpoint: "" };
  body.innerHTML = '<div class="sheet-head"><h3>Team settings</h3><button class="round-btn dark" data-close type="button">✕</button></div>' +
    '<div class="card-field"><label>TEAM NAME</label><input id="teamName" type="text" maxlength="40" placeholder="e.g. Syosset Thunder" value="' + esc(S.teamName || "") + '"></div>' +
    '<div class="card-field"><label>TEAM COLOUR</label><div class="color-row">' +
      TEAM_COLORS.map(([n, c]) => '<button type="button" class="swatch' + ((S.teamColor || "#ff2d3d") === c ? " on" : "") + '" data-c="' + c + '" style="--c:' + c + '" aria-label="' + n + '"></button>').join("") +
    "</div></div>" +
    '<div class="card-field"><label>AI CONNECTION (OPTIONAL · SAVED ON THIS PHONE)</label>' +
    '<select id="aiProv" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);margin-bottom:8px;font:inherit">' +
      '<option value="gemini"' + (cfg.provider === "gemini" ? " selected" : "") + '>Google Gemini API</option>' +
      '<option value="openai"' + (cfg.provider === "openai" ? " selected" : "") + '>OpenAI-compatible API</option>' +
      '<option value="proxy"' + (cfg.provider === "proxy" ? " selected" : "") + '>Custom Proxy URL</option>' +
    '</select>' +
    '<input id="aiKey" type="password" autocomplete="off" placeholder="API key (stored only on this device)" value="' + esc(cfg.apiKey || "") + '" style="margin-bottom:8px">' +
    '<input id="aiModel" type="text" autocomplete="off" placeholder="Model (optional, e.g. gemini-2.5-flash)" value="' + esc(cfg.model || "") + '" style="margin-bottom:8px">' +
    '<input id="aiEnd" type="url" autocomplete="off" placeholder="Endpoint URL (for Proxy or custom OpenAI base)" value="' + esc(cfg.endpoint || "") + '">' +
    '<div class="card-actions" style="margin-top:8px"><button class="add-btn" id="aiSaveBtn" type="button">Save AI</button>' +
    '<button class="ghost-btn" id="aiTestBtn" type="button">Test connection</button></div>' +
    '<p class="step-sub" id="aiCfgMsg">Leave blank to use the built-in offline coaching guide.</p></div>' +
    '<div class="card-field"><label>SHARE WITH PARENTS & GUARDIANS</label>' +
    '<div class="card-actions"><button class="add-btn" id="copyParentBtn" type="button">Copy parent summary</button></div>' +
    '<p class="step-sub" id="copyParentMsg">Copies a clean text summary for your parent group chat. (Team ID: ' + shareCode() + ')</p></div>' +
    '<div class="card-field"><label>LEAGUE RULES — AGES 9–11</label>' +
    LEAGUE_RULES.map((r) => '<div class="info-row"><span>' + r.label + "</span><b>" + r.value + "</b></div>").join("") + "</div>" +
    '<div class="card-field"><label>BACKUP · EVERYTHING IS SAVED ONLY ON THIS PHONE</label>' +
    '<div class="card-actions"><button class="add-btn" id="backupSave" type="button">Save a backup file</button>' +
    '<label class="ghost-btn file-btn">Restore from file<input id="backupLoad" type="file" accept=".json,application/json"></label></div>' +
    '<p class="step-sub" id="backupMsg">Save one after every practice, or before you switch phones.</p></div>';
  showSheet("infoModal");
  body.querySelector("[data-close]").addEventListener("click", () => hideSheet("infoModal"));
  const nm = document.getElementById("teamName");
  nm.addEventListener("input", () => { S.teamName = nm.value.trim(); save(); });
  body.querySelectorAll(".swatch").forEach((b) => b.addEventListener("click", () => {
    S.teamColor = b.dataset.c; save(); applyTeamColor();
    body.querySelectorAll(".swatch").forEach((x) => x.classList.toggle("on", x === b));
  }));
  const readAiCfg = () => ({
    provider: document.getElementById("aiProv").value,
    apiKey: document.getElementById("aiKey").value.trim(),
    model: document.getElementById("aiModel").value.trim(),
    endpoint: document.getElementById("aiEnd").value.trim(),
  });
  document.getElementById("aiSaveBtn").addEventListener("click", () => {
    if (typeof CCAI !== "undefined" && CCAI.setConfig) CCAI.setConfig(readAiCfg());
    updateAiStatus();
    document.getElementById("aiCfgMsg").textContent = "Saved on this device.";
  });
  document.getElementById("aiTestBtn").addEventListener("click", async () => {
    if (typeof CCAI !== "undefined" && CCAI.setConfig) CCAI.setConfig(readAiCfg());
    const msg = document.getElementById("aiCfgMsg");
    msg.textContent = "Testing connection…";
    const res = await CCAI.testConnection();
    msg.textContent = res.ok ? "Connected (" + res.via + "): " + res.reply : "Failed: " + res.error;
    updateAiStatus();
  });
  document.getElementById("copyParentBtn").addEventListener("click", async () => {
    const txt = parentSummaryText(), msg = document.getElementById("copyParentMsg");
    try { await navigator.clipboard.writeText(txt); msg.textContent = "Copied! Paste it into your parent text thread."; }
    catch (e) { msg.textContent = txt; }
  });
  document.getElementById("backupSave").addEventListener("click", exportBackup);
  document.getElementById("backupLoad").addEventListener("change", (e) => {
    if (e.target.files[0]) importBackup(e.target.files[0], document.getElementById("backupMsg"));
  });
}
document.getElementById("rulesBtn").addEventListener("click", openTeamSettings);

/* ---------- Ask Coach ---------- */
/* Ask Coach, laid out like a chat app: an empty screen with suggestions,
 * then your questions on the right and Coach's answers as plain text. */
const CHAT_SUGGEST = [
  ["My kids keep whining", "and complaining about everything"],
  ["They all bunch up", "around the ball"],
  ["Nobody passes", "one kid hogs the ball"],
  ["How do I teach a lay-up?", "to 9-year-olds"],
  ["Fix their shooting form", "simple cues that work"],
  ["League rules", "for ages 9–11"],
];
function renderChat() {
  const log = document.getElementById("chatLog");
  log.innerHTML = "";
  if (!S.chat.length) {
    log.innerHTML = '<div class="cg-empty"><div class="cg-orb" aria-hidden="true"></div><h1 class="cg-hello">What can I help with, Coach?</h1>' +
      '<div class="cg-sugs">' + CHAT_SUGGEST.map(([t, sub]) => '<button type="button" class="cg-sug" data-q="' + esc(t + " " + sub) + '"><b>' + esc(t) + "</b><span>" + esc(sub) + "</span></button>").join("") + "</div></div>";
    log.querySelectorAll(".cg-sug").forEach((b) => b.addEventListener("click", () => {
      document.getElementById("chatInput").value = b.dataset.q;
      document.getElementById("chatForm").requestSubmit();
    }));
    return;
  }
  const top = document.createElement("div");
  top.className = "cg-top";
  top.innerHTML = '<button type="button" class="cg-new">New chat</button>';
  top.firstChild.addEventListener("click", () => { S.chat = []; save(); renderChat(); });
  log.appendChild(top);
  for (const m of S.chat) log.appendChild(msgEl(m));
  requestAnimationFrame(() => { const sc = document.getElementById("frameScroll"); if (sc && document.body.dataset.screen === "coach") sc.scrollTop = sc.scrollHeight; });
}

/* One chat bubble. Coach bubbles say which engine wrote them (ai.js). */
function msgEl(m) {
  const d = document.createElement("div");
  d.className = "msg " + (m.who === "me" ? "me" : "coach");
  if (m.who !== "me") { const h = document.createElement("div"); h.className = "cg-who"; h.textContent = "Coach"; d.appendChild(h); }
  const b = document.createElement("span");
  b.className = "cg-body";
  b.textContent = m.text;
  d.appendChild(b);
  if (m.who !== "me" && m.via) {
    const t = document.createElement("span");
    t.className = "via-tag";
    t.textContent = m.via;
    d.appendChild(t);
  }
  return d;
}

/* The last few turns, so the memoryless AI can follow the conversation. */
function chatHistory(list, n) {
  return list.slice(-n).map((m) => (m.who === "me" ? "Coach asked: " : "You answered: ") + m.text).join("\n");
}

/* Adds a coach bubble, streams the AI's answer into it, then saves. */
async function aiReply(list, render, logId, prompt, local) {
  const m = { who: "coach", text: "Thinking\u2026" };
  list.push(m);
  render();
  const el = document.getElementById(logId).lastElementChild;
  const r = await CCAI.ask(prompt, {
    local,
    onText: (t) => { const b = el && el.isConnected && el.querySelector(".cg-body"); if (b) b.textContent = t; },
  });
  m.text = r.text; m.via = r.via;
  save(); render();
  updateAiStatus();
}

document.getElementById("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = document.getElementById("chatInput");
  const q = inp.value.trim();
  if (!q) return;
  const history = chatHistory(S.chat, 6);
  S.chat.push({ who: "me", text: q });
  inp.value = "";
  save();
  aiReply(S.chat, renderChat, "chatLog",
    (history ? "Earlier in this conversation:\n" + history + "\n\n" : "") + "The coach asks: " + q,
    () => coachAnswer(q)); // offline fallback — see coach.js
});

/* Which engine answers, plus Private mode (cloud off). */
async function updateAiStatus() {
  const el = document.getElementById("aiStatus");
  if (!el) return;
  const eng = await CCAI.engine();
  const label = { "Gemini": "Gemini \u00B7 API", "OpenAI": "OpenAI \u00B7 API", "API": "Connected API", "Claude": "Claude \u00B7 cloud", "On-device": "On-device AI", "Offline guide": "Offline guide (no AI available)" }[eng] || eng;
  el.querySelector("[data-engine]").textContent = label;
  const pb = el.querySelector("[data-private]");
  pb.classList.toggle("on", CCAI.isPrivate());
  pb.textContent = CCAI.isPrivate() ? "Private: on" : "Private: off";
}
document.querySelector("#aiStatus [data-private]").addEventListener("click", () => {
  CCAI.setPrivate(!CCAI.isPrivate());
  updateAiStatus();
});
updateAiStatus();
setTimeout(updateAiStatus, 2500); // the host's AI can arrive after load
CCAI.attachMic(document.getElementById("chatForm"), document.getElementById("chatInput"));

/* ---------- Drive Podcast ----------
 * One button on the way to practice: a 2–3 minute talk read aloud by the
 * phone — last practice, today's mission, the kids' focus, one coaching
 * tip. CourtCoach writes it from the app's own data; when Claude or the
 * on-device AI is available it rewrites it to sound like a real host.
 * Kids are sent to the AI as jersey numbers only; names go back in here. */
const POD_TIPS = [
  "Praise the effort out loud, and correct the skill quietly, one kid at a time.",
  "If more than three kids are standing in a line, split the group. Lines are where attention dies.",
  "Demo in under thirty seconds. Show it, don't explain it. Then let them play.",
  "Ask before you tell. Freeze the game and ask: who's open? Let a kid answer.",
  "Use names when you praise. 'Nice pass, Liam' lands ten times harder than 'nice pass'.",
  "End every game on a make. Let the last kid shoot until it goes in.",
  "Never use running as punishment. Running should feel like part of the game.",
  "Pick one thing to correct today — the focus — and let everything else go.",
];

function lastPractice() {
  const today = new Date().toDateString();
  const past = (S.log || []).filter((l) => l.date !== today);
  return past[past.length - 1] || null;
}

/* The drive podcast works with zero typing: everything comes from today's
 * plan and the app's own library. The recap and "kids to watch" only play
 * when the app actually has that data. */
const POD_KIDS = ["listen", "whin", "bunch", "nobody", "reach"];
function firstSentences(t, n) { return (t.match(/[^.!?]+[.!?]+/g) || [t]).slice(0, n).join(" ").trim(); }

function podcastText() {
  const day = dayNum();
  const last = lastPractice();
  const items = planItems();
  const tc = teamCode();
  const warm = items[0];
  const games = items.slice(1).filter((x) => x.cat === "game" || x.cat === "classic");
  const workers = S.roster.filter((k) => k.placement && k.placement.workOn);
  const pick = workers.length ? [0, 1, 2].map((n) => workers[(day + n) % workers.length]).filter((k, i, a) => a.indexOf(k) === i) : [];
  const kidTopic = COACH_TOPICS.find((t) => t.keys[0] === POD_KIDS[day % POD_KIDS.length]);
  const clean = (x) => String(x || "").replace(/\.$/, "");
  const parts = ["Welcome to the CourtCoach drive podcast. Here's today's practice, " + new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + ", in about three minutes."];
  if (last) parts.push("Quick look back: last time you got through " + last.done.length + " of " + last.total + " phases. " +
    (last.done.length < last.total ? "You ran short on time, so today keep the water break short and move between games fast." : "You finished the whole plan. Nice work."));
  parts.push("Today's Team Code is: " + tc.code + ". It means: " + tc.means + " Teach it in the first huddle and have them shout it at the end.");
  parts.push("Your focus today: " + emphasisOfDay() + ". That's the one thing you correct all day. Let everything else go.");
  if (warm) parts.push("Start with the warm-up, " + warm.name + ", " + (warm.minutes || 8) + " minutes. " + clean(firstSentences(warm.run, 2)) + "." +
    (warm.cue ? " Your cue: " + clean(warm.cue) + "." : ""));
  games.forEach((g, n) => {
    parts.push((n === 0 ? "Then the games. First up, " : n === games.length - 1 ? "Last game, " : "Next, ") + g.name + ". " +
      "Here's how it works: " + clean(firstSentences(g.run, 2)) + "." +
      (g.cue ? " What you shout: " + clean(g.cue) + "." : "") +
      (g.points && g.points[0] ? " Watch for this: " + clean(g.points[0]) + "." : ""));
  });
  parts.push("Start everyone at Green. When a kid gets it three times in a row, move them up to Blue.");
  if (pick.length) parts.push("A few kids to watch today. " + pick.map((k) => k.name + " is working on " + clean(k.placement.workOn) + ".").join(" ") + " Catch them doing it right, and tell them.");
  if (kidTopic) parts.push("Now, handling the kids. " + firstSentences(kidTopic.answer, 3));
  parts.push("Finish with the closing huddle: two kids each name one thing a teammate did well, then hands in.");
  parts.push("Today's coaching tip: " + POD_TIPS[day % POD_TIPS.length]);
  parts.push("That's it. Phone in your pocket, the timer will call the phases. Have a great practice.");
  return parts.join(" ");
}

let podRun = 0;
async function openPodcast() {
  document.getElementById("briefPanel").classList.remove("hidden");
  const txt = document.getElementById("audioText");
  const via = document.getElementById("podVia");
  if (AB.state === "playing" || AB.state === "paused") return; // keep what's playing
  const run = ++podRun;
  const base = podcastText();
  txt.textContent = base;
  via.textContent = "CourtCoach version · ready to play";
  if (typeof askJSON !== "function" || (typeof CCAI !== "undefined" && CCAI.isPrivate && CCAI.isPrivate())) return;
  via.textContent = "CourtCoach version · AI is polishing it…";
  // Names out, unique tokens [P1], [P2]... in, for the AI.
  let anon = base;
  const podTokens = [];
  S.roster.forEach((k, idx) => {
    const tok = "[P" + (idx + 1) + "]";
    podTokens.push([tok, k.name]);
    if (k.name) anon = anon.split(k.name).join(tok);
  });
  const res = await askJSON(
    "Rewrite this as a natural, upbeat 3-minute podcast script, one host talking to a volunteer youth basketball coach driving to practice. " +
    "Keep every fact, game name, player token ([P1], etc.), the Team Code and the focus exactly; add nothing new; about 450 words; plain spoken sentences, no headings, no lists, no stage directions.\n\n" +
    anon + "\n\nJSON: {\"script\": \"...\"}. This answer may run longer than 150 words.", "default");
  if (run !== podRun || AB.state === "playing" || AB.state === "paused") return;
  if (res && res.data && typeof res.data.script === "string" && res.data.script.length > 400) {
    let out = res.data.script.replace(/\s+/g, " ").trim();
    for (const [tok, name] of podTokens) out = out.split(tok).join(name);
    txt.textContent = out;
    via.textContent = "Written by " + res.via + " · ready to play";
  } else {
    via.textContent = "CourtCoach version · ready to play";
  }
}
const bo = document.getElementById("briefOpen"); if (bo) bo.addEventListener("click", openPodcast);
const ce = document.getElementById("courtEvalBtn"); if (ce) ce.addEventListener("click", () => window.dispatchEvent(new CustomEvent("cc-open", { detail: "evaluator" })));
document.getElementById("briefClose").addEventListener("click", () => {
  document.getElementById("briefPanel").classList.add("hidden");
});

/* Audio Brief playback — the device's own speechSynthesis voice.
 * A plain file has no TTS service to call (that needs a server + key),
 * so this is the phone's built-in voice, made reliable the iPhone way:
 *  - speak() is called synchronously inside the tap handler — iOS
 *    silently refuses speech that is started later or async.
 *  - The Brief is split into sentence-size utterances queued in order;
 *    one long utterance silently dies on iOS.
 *  - cancel() runs first to clear any stuck queue, then resume() —
 *    iOS can leave speechSynthesis wedged in a paused state.
 *  - getVoices() is usually empty until voiceschanged fires, so the
 *    voice list is warmed up on load and cached; the tap handler picks
 *    a real English voice from the cache (or a fresh getVoices()) and
 *    never blocks waiting for the list.
 *  - Pause is cancel-and-remember-the-sentence (iOS pause()/resume()
 *    often never resumes); Resume re-queues from that sentence. The
 *    status line always says what is actually happening, and an error
 *    puts the button back to Listen with an error line — never a fake
 *    "playing" state. */
const AB = { chunks: [], at: 0, state: "idle", run: 0, voice: null };

function abPickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const vs = speechSynthesis.getVoices();
  if (!vs.length) return AB.voice; // list not loaded yet — keep the cache
  const en = vs.filter((v) => (v.lang || "").toLowerCase().startsWith("en"));
  AB.voice = en.find((v) => v.default) || en[0] || vs[0];
  return AB.voice;
}
if ("speechSynthesis" in window) {
  abPickVoice();
  speechSynthesis.addEventListener("voiceschanged", abPickVoice);
}

function abChunks(text) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  if (!flat) return [];
  const sentences = flat.match(/[^.!?]+[.!?]+["'”’)\]]*\s*|[^.!?]+$/g) || [flat];
  const out = [];
  for (let s of sentences) {
    s = s.trim();
    while (s.length > 170) { // still too long for iOS — break at a comma/space
      let cut = s.lastIndexOf(", ", 170);
      if (cut < 60) cut = s.lastIndexOf(" ", 170);
      if (cut < 60) cut = 170;
      out.push(s.slice(0, cut).trim());
      s = s.slice(cut).trim().replace(/^,\s*/, "");
    }
    if (s) out.push(s);
  }
  return out.filter(Boolean);
}

function abUI() {
  const btn = document.getElementById("audioSpeak");
  const status = document.getElementById("audioStatus");
  const err = document.getElementById("audioError");
  btn.textContent = AB.state === "playing" ? "⏸ Pause" : AB.state === "paused" ? "▶ Resume" : "▶ Listen";
  if (AB.state === "playing" || AB.state === "paused") {
    status.textContent = (AB.state === "playing" ? "Playing" : "Paused") +
      " · sentence " + Math.min(AB.at + 1, AB.chunks.length) + " of " + AB.chunks.length;
    status.classList.remove("hidden");
  } else {
    status.classList.add("hidden");
  }
  if (AB.state !== "error") err.classList.add("hidden");
}

function abFail(msg) {
  AB.run++; // invalidate handlers from the run that just failed
  AB.state = "error";
  const err = document.getElementById("audioError");
  err.textContent = msg;
  err.classList.remove("hidden");
  document.getElementById("audioSpeak").textContent = "▶ Listen";
  document.getElementById("audioStatus").classList.add("hidden");
}

function abSpeakFrom(start) {
  // Only ever called from inside a tap handler — see the note above.
  const run = ++AB.run;
  speechSynthesis.cancel(); // clear any stuck queue first
  speechSynthesis.resume(); // un-wedge iOS's paused state
  AB.at = start;
  AB.state = "playing";
  const voice = abPickVoice();
  AB.chunks.slice(start).forEach((chunk, i) => {
    const u = new SpeechSynthesisUtterance(chunk);
    if (voice) u.voice = voice;
    const idx = start + i;
    const last = idx === AB.chunks.length - 1;
    u.onstart = () => { if (run === AB.run) { AB.at = idx; abUI(); } };
    u.onend = () => {
      if (run !== AB.run) return;
      AB.at = idx + 1;
      if (last) { AB.state = "idle"; AB.at = 0; }
      abUI();
    };
    u.onerror = (ev) => {
      if (run !== AB.run) return;
      if (ev.error === "canceled" || ev.error === "interrupted") return; // our own cancel()
      abFail("The voice stopped (" + ev.error + "). Tap Listen to try again — the text is above.");
    };
    speechSynthesis.speak(u);
  });
  speechSynthesis.resume();
  abUI();
}

function audioReset() {
  AB.run++;
  AB.state = "idle"; AB.at = 0; AB.chunks = [];
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  abUI();
}

document.getElementById("audioSpeak").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) {
    abFail("This device has no speech voice — the podcast text is above.");
    return;
  }
  if (AB.state === "playing") { // Pause: stop the voice, remember the sentence
    AB.run++;
    speechSynthesis.cancel();
    AB.state = "paused";
    abUI();
    return;
  }
  if (AB.state === "paused") { abSpeakFrom(AB.at); return; } // Resume from that sentence
  AB.chunks = abChunks(document.getElementById("audioText").textContent);
  if (!AB.chunks.length) { abFail("There's no podcast text yet — close and open the podcast again."); return; }
  abSpeakFrom(0);
});
document.getElementById("audioStop").addEventListener("click", audioReset);

document.querySelectorAll("[data-go-team]").forEach((b) =>
  b.addEventListener("click", () => window.dispatchEvent(new CustomEvent("cc-open", { detail: b.dataset.goTeam })))
);
