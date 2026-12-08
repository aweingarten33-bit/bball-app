/* CourtCoach — evaluator.js
 *
 * The AI Position Evaluator's decision module.
 *
 * IMPORTANT — how this maps to the hosted app: in the hosted CourtCoach,
 * pressing "Place everyone" sends the coach's picks to a live AI that
 * grounds its answer online at evaluation time. This plain-file build has
 * no server and makes NO network call. The evaluation below is a local,
 * deterministic stand-in that follows the same logic the research supports
 * (guards = ball-handling + passing weighted heaviest; wings = shooting +
 * finishing; bigs = height + finishing; positions are try-first/also-try,
 * never a lock — see the evaluation research report, §7).
 *
 * To wire the real thing later, replace `evaluateTeam()` with a call to
 * your endpoint that takes the same input shape and returns the same
 * output shape:
 *
 *   input : { kids: [{ id, heightRank (0 = tallest .. 1 = shortest),
 *                      picks: { Shooting: sentenceIndex|null, ... } }] }
 *   output: [{ id, tryFirst: 1..5, alsoTry: 1..5,
 *              why: "plain words quoting the coach's picks",
 *              workOn: "one thing to work on" }]
 */

function stationLevel(station, idx) {
  if (idx === null || idx === undefined) return null; // not seen — unknown
  const max = SENTENCES[station].length - 1;
  return max === 0 ? 0 : idx / max; // 0 (lowest) .. 1 (highest)
}

function positionName(n) {
  const p = POSITIONS.find((p) => p.n === n);
  return p ? p.n + " · " + p.name : String(n);
}

/* Score each position 1–5 for one kid. Height is a within-team relative:
 * heightRank 0 = tallest on this team, 1 = shortest. */
function scorePositions(kid, heightRank) {
  const L = {};
  for (const s of STATIONS) L[s] = stationLevel(s, kid.picks[s]);
  const seen = (v) => (v === null ? 0.5 : v); // unseen = neutral, never a penalty

  const dribble = seen(L["Dribbling"]);
  const passing = seen(L["Passing"]);
  const shooting = seen(L["Shooting"]);
  const layups = seen(L["Lay-ups"]);
  const tall = 1 - heightRank; // 1 = tallest on the team

  return {
    1: dribble * 0.55 + passing * 0.45,
    2: shooting * 0.6 + dribble * 0.25 + passing * 0.15,
    3: shooting * 0.35 + layups * 0.35 + passing * 0.3,
    4: layups * 0.45 + tall * 0.4 + shooting * 0.15,
    5: tall * 0.6 + layups * 0.4,
    _levels: L,
  };
}

function quotePicks(kid, stations) {
  const parts = [];
  for (const s of stations) {
    const idx = kid.picks[s];
    if (idx !== null && idx !== undefined) {
      parts.push("at " + s + " you saw: \u201C" + SENTENCES[s][idx] + "\u201D");
    }
  }
  return parts;
}

const WHY_LEAD = {
  1: "They can bring the ball up and get it to a teammate",
  2: "They shoot it well enough to score from outside",
  3: "They do a bit of everything — shoot, finish, pass",
  4: "They finish near the basket and are big enough to play inside",
  5: "They are one of the tallest on the team and finish close in",
};

const WHY_STATIONS = {
  1: ["Dribbling", "Passing"],
  2: ["Shooting", "Dribbling"],
  3: ["Shooting", "Lay-ups", "Passing"],
  4: ["Lay-ups"],
  5: ["Lay-ups"],
};

function buildWhy(kid, pos) {
  const quotes = quotePicks(kid, WHY_STATIONS[pos]);
  if (!quotes.length) return WHY_LEAD[pos] + ".";
  return WHY_LEAD[pos] + " — " + quotes.join("; ") + ".";
}

function buildWorkOn(kid) {
  let worst = null;
  let worstVal = Infinity;
  for (const s of STATIONS) {
    const idx = kid.picks[s];
    if (idx === null || idx === undefined) continue;
    const lvl = stationLevel(s, idx);
    if (lvl < worstVal) { worstVal = lvl; worst = s; }
  }
  if (!worst) return "Keep rotating them through every spot.";
  return WORK_ON[worst];
}

/* Assign try-first spots: strongest fits first, at most 2 kids per spot
 * (with ~10 kids and 5 spots, each spot gets a try-first kid and a kid
 * also learning it — never called starters/subs). */
function evaluateTeam(kids) {
  const n = kids.length;
  const heights = kids
    .map((k) => ({ id: k.id, rank: k.heightRank === undefined ? 0.5 : k.heightRank }))
    .sort((a, b) => a.rank - b.rank);
  const heightRankOf = {};
  heights.forEach((h, i) => { heightRankOf[h.id] = n <= 1 ? 0.5 : i / (n - 1); });

  const scored = kids.map((k) => {
    const scores = scorePositions(k, heightRankOf[k.id]);
    const order = [1, 2, 3, 4, 5].sort((a, b) => scores[b] - scores[a]);
    return { kid: k, scores, order, margin: scores[order[0]] - scores[order[1]] };
  });

  // Strongest opinions get their first choice first.
  scored.sort((a, b) => b.margin - a.margin);
  const spotCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const results = {};
  for (const s of scored) {
    let placed = null;
    for (const pos of s.order) {
      if (spotCount[pos] < 2) { placed = pos; break; }
    }
    if (placed === null) placed = s.order[0];
    spotCount[placed]++;
    const alsoTry = s.order.find((p) => p !== placed);
    results[s.kid.id] = {
      id: s.kid.id,
      tryFirst: placed,
      alsoTry: alsoTry,
      why: buildWhy(s.kid, placed),
      workOn: buildWorkOn(s.kid),
    };
  }
  return kids.map((k) => results[k.id]);
}
