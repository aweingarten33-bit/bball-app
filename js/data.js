/* CourtCoach — data.js
 * All content data for the app: demo roster, positions, evaluation
 * sentence ladders, stations/drills, call-outs, league rules.
 *
 * Evaluation sentences are plain-wording adaptations of real evaluation
 * forms researched 2026-12-07 (Special Olympics basketball skills
 * assessment ladders, PE rubrics, youth tryout anchors) — see
 * BUILD-NOTES.md. The first two Shooting sentences are Andrew's own words.
 */

const POSITIONS = [
  { n: 1, name: "Point Guard",    plain: "Brings the ball up and starts the play." },
  { n: 2, name: "Shooting Guard", plain: "Scores from outside and moves without the ball." },
  { n: 3, name: "Small Forward",  plain: "Does a bit of everything, out on the wing." },
  { n: 4, name: "Power Forward",  plain: "Plays near the basket, sets screens, rebounds." },
  { n: 5, name: "Center",         plain: "Plays closest to the basket, rebounds, protects the rim." },
];

/* Spot locations on the Home half-court, as % of the court box.
 * Two kids per spot are offset left/right of the spot centre. */
const SPOTS = {
  1: { x: 50, y: 16 },
  2: { x: 80, y: 36 },
  3: { x: 20, y: 36 },
  4: { x: 70, y: 74 },
  5: { x: 42, y: 80 },
};

/* Demo roster — the same 9 demo kids as the hosted app.
 * Fully removable on the Team page ("Start with my team"). */
const DEMO_ROSTER = [
  { id: "k-noah",   name: "Noah",   number: 4 },
  { id: "k-liam",   name: "Liam",   number: 7 },
  { id: "k-mason",  name: "Mason",  number: 10 },
  { id: "k-ethan",  name: "Ethan",  number: 12 },
  { id: "k-lucas",  name: "Lucas",  number: 15 },
  { id: "k-jack",   name: "Jack",   number: 22 },
  { id: "k-owen",   name: "Owen",   number: 24 },
  { id: "k-henry",  name: "Henry",  number: 29 },
  { id: "k-leo",    name: "Leo",    number: 1 },
];

/* The four stations, in order. */
const STATIONS = ["Shooting", "Lay-ups", "Passing", "Dribbling"];

/* Pick-the-one-sentence ladders, lowest first. The coach taps the ONE
 * sentence that fits the kid at each station (or skips the station).
 * No scores or numbers are ever shown to the coach — the index is only
 * used internally by evaluator.js. */
const SENTENCES = {
  "Shooting": [
    "Can't get the ball up to the basket yet",
    "Pushes it up with two hands from their chest",
    "One hand, elbow under the ball — makes them from close in",
    "Same shot every time, and makes them from further out",
  ],
  "Lay-ups": [
    "Goes up off two feet, shoves it up under the basket",
    "One hand, but off the wrong foot half the time",
    "Right steps on their strong side, up off one foot, uses the backboard",
    "Both sides — right and left",
  ],
  "Passing": [
    "Their passes don't really get to their partner",
    "It gets there sometimes, but their partner has to chase it or fumbles it",
    "Their passes arrive where their partner can catch them — and they catch it clean coming back",
  ],
  "Dribbling": [
    "Loses the ball, has to chase it",
    "Can dribble standing still, but stares at the ball, one hand only",
    "Moves with it, eyes up sometimes, mostly their strong hand",
    "Eyes up, both hands, keeps it under control",
  ],
};

/* One thing to work on, per station, keyed by how low the pick was. */
const WORK_ON = {
  "Shooting": "Getting the shot up with one hand — start 2–4 feet out, elbow under the ball.",
  "Lay-ups": "The right steps — outside foot, inside foot, up off one foot, use the backboard.",
  "Passing": "Passes that arrive — step into it, two hands, aim at their partner's chest.",
  "Dribbling": "Keeping the ball — fingertips, below the waist, a little every practice with the weak hand.",
};

/* Call-outs — the only four. One home: the strip under the Practice header.
 * Meanings supplied by Andrew 2026-12-07. */
const CALLOUTS = [
  { word: "Airplane",   meaning: "Arms wide like wings — hands in the passing lanes, no reaching." },
  { word: "Skyscraper", meaning: "Jump straight up, arms high — contest without leaning, rebound at the highest point." },
  { word: "Radar",      meaning: "Head up, scan the floor — see teammates and defenders, ball and man." },
  { word: "Velcro",     meaning: "Stick tight to your player — on their hip through cuts and screens." },
];

/* Drills. Every drill carries its own coach content:
 * Coaching Points / How to Run (2 short lines) / Equipment.
 * No "say this" line, no duplicated sentences between sections. */
const DRILLS = {
  "Shooting": [
    {
      name: "Close Shots From 5 Spots", minutes: 8,
      points: ["Elbow under the ball, guide hand on the side only", "Follow-through held until the ball arrives", "Same form on every spot — move in if it breaks"],
      run: "Five spots around the basket, 3–4 feet out. Pairs: shoot 5, rebound your own, rotate.",
      equipment: "1 ball per pair",
    },
    {
      name: "Form Shooting — One Hand", minutes: 6,
      points: ["Ball on fingertips, not the palm", "Guide hand behind the back for the first round", "Step back only after 5 good-form shots"],
      run: "One hand only, 3 feet from the rim, 5 shots. Add the guide hand back on the side for round two.",
      equipment: "1 ball each",
    },
    {
      name: "Free Throws", minutes: 5,
      points: ["Same routine every time — dribble, set, shoot", "Eyes on the rim, not the ball", "Hold the follow-through"],
      run: "Pairs at the line: 2 shots, rebound, switch. Keep the same routine on every shot.",
      equipment: "1 ball per pair",
    },
  ],
  "Lay-ups": [
    {
      name: "One-Step Lay-up Lines", minutes: 8,
      points: ["Outside foot, inside foot, up — right side: right, left, up", "Outside hand only on that side", "Aim for the top corner of the square"],
      run: "Feet together on the right side: step, jump off the inside foot, shoot. Walk it, then jog it, then add the dribble; mirror on the left.",
      equipment: "1 ball per line",
    },
    {
      name: "Mikan Drill", minutes: 5,
      points: ["Catch the ball out of the net before it bounces", "Keep the ball up high — chest or head", "Alternate sides every shot"],
      run: "One player under the basket: right-hand lay-up, catch, step across, left-hand lay-up. Keep going for 30–60 seconds, then rotate.",
      equipment: "1 ball per player at the basket",
    },
  ],
  "Passing": [
    {
      name: "Partner Passing — Chest and Bounce", minutes: 8,
      points: ["Step toward your partner on every pass", "Finish thumbs down, palms out", "Bounce pass hits the floor two-thirds of the way over, arrives waist-high"],
      run: "Partners face each other, about 10 feet apart. 15 chest passes, then 15 bounce passes, then switch roles and repeat.",
      equipment: "1 ball per pair",
    },
    {
      name: "Monkey in the Middle", minutes: 6,
      points: ["Fake a pass to make a pass", "Receiver shows target hands and moves to get open", "No dribbling — pivot and pass"],
      run: "Two passers, one defender in the middle. Passers keep the ball away for 30 seconds, then the defender swaps out.",
      equipment: "1 ball per group of 3",
    },
  ],
  "Dribbling": [
    {
      name: "Dribble Warm-up", minutes: 5,
      points: ["Fingertips — push the ball, don't slap it", "Ball below the waist", "Eyes up: call out the fingers the coach holds up"],
      run: "Everyone with a ball, standing in a grid. 20 seconds right hand, 20 left, 20 low and hard; coach holds up fingers to check eyes.",
      equipment: "1 ball each",
    },
    {
      name: "Dribbling in Place", minutes: 5,
      points: ["Knees bent, butt down", "Same control with the weak hand", "Cross it low, in front, at waist height or below"],
      run: "In place: right-hand block, left-hand block, then crossovers in place. Short blocks, reset the stance between each.",
      equipment: "1 ball each",
    },
    {
      name: "Dribble and Freeze", minutes: 6,
      points: ["Stop under control — no travelling on the freeze", "Head up while moving", "Weak hand on the way back"],
      run: "Kids dribble anywhere in the area. On the whistle (or 'freeze'), everyone stops dead, ball held, eyes on the coach; go again on the next whistle.",
      equipment: "1 ball each",
    },
    {
      name: "Dribble Around the Cones", minutes: 6,
      points: ["Switch hands at every cone", "Ball beside the foot, not in front", "Outside hand on the return trip"],
      run: "A line of 5–6 cones: weave through dribbling, cross over at each cone. Hand the ball to the next kid and go again.",
      equipment: "1 ball per line · 5–6 cones",
    },
  ],
};

/* The last block of practice — after the stations, nothing after it. */
const FINAL_BLOCK = {
  name: "3-on-3 Half Court", minutes: 12,
  points: ["Everyone touches the ball before a shot", "Player-to-player defence only — no zone", "Rotate fresh kids in every few minutes"],
  run: "Short games to one hoop, even teams of 3. Check the ball at the top after each basket.",
  equipment: "Pinnies",
};

/* League rules presets (USA Basketball ages 9–11 guidance). */
const LEAGUE_RULES = [
  { label: "Ball", value: "Size 6 (28.5 in)" },
  { label: "Basket height", value: "9 ft" },
  { label: "Free-throw line", value: "14 ft" },
  { label: "3-point scoring", value: "None — every field goal is 2" },
  { label: "Defence", value: "Player-to-player only — no zone, no double-teams" },
  { label: "Playing time", value: "Equal in periods 1–3" },
  { label: "Positions", value: "Rotate everyone through every spot" },
];

/* =====================================================================
 * PRACTICE BUILDER CONTENT (js/practice.js builds today's plan from it)
 *
 * Every block: name, minutes, cue (3–5 words, spoken by the timer),
 * run (how to run it), levels (green / blue / black — same game, a
 * little harder), points, equipment, and an animated diagram.
 *
 * Diagram format (js/diagram.js): half court 100 x 94, basket at the top
 * (50, 9). actors: { k: "o" offense | "x" defense | "b" ball, n: label,
 * f: [[t, x, y], ...] } with t from 0 to 1 over one loop of `dur` seconds.
 * cones: [[x, y]]. A ball with `on: index` rides with that actor.
 * ===================================================================== */

/* Injury-prevention warm-up — CourtCoach's own 8-minute routine built
 * from the elements the youth programs have in common (SHRed Injuries
 * Basketball, FIFA 11+ Kids): running, change of direction, landing,
 * balance, strength. It is NOT the official program of either. */
const WARMUP = {
  key: "warmup", type: "warmup", name: "Ready-to-Play Warm-up", minutes: 8, station: "Warm-up",
  cue: "Land soft, knees out",
  run: "Two lines on the baseline. Each move goes to half court and back, then the next move. The timer calls each one.",
  moves: [
    { name: "Jog and high knees", cue: "Light, quiet feet" },
    { name: "Side shuffle", cue: "Stay low, don't cross" },
    { name: "Power skips", cue: "Drive the knee up" },
    { name: "Squat jumps, freeze on landing", cue: "Land like a ninja" },
    { name: "Walking lunges", cue: "Knee over the ankle" },
    { name: "One-leg balance, ball around the waist", cue: "Stand tall, flamingo" },
    { name: "Hop and stick, each leg", cue: "Hop, stick, hold two" },
    { name: "Quick feet, then sprint", cue: "Fast feet, then go" },
  ],
  points: ["Knees push out over the toes on every landing — never cave in", "Soft, quiet landings: toes, then heels", "Same routine every practice so the kids learn it by heart"],
  equipment: "Nothing (one ball each for the balance move)",
  diagram: { dur: 4, cones: [[20, 50], [80, 50]], actors: [
    { k: "o", n: "", f: [[0, 20, 90], [0.5, 20, 52], [1, 20, 90]] },
    { k: "o", n: "", f: [[0, 40, 90], [0.5, 40, 52], [1, 40, 90]] },
    { k: "o", n: "", f: [[0, 60, 90], [0.5, 60, 52], [1, 60, 90]] },
    { k: "o", n: "", f: [[0, 80, 90], [0.5, 80, 52], [1, 80, 90]] },
  ] },
};

/* Small-sided games — the skill stations, played as games. */
const GAMES = {
  "Shooting": [
    {
      key: "beat-the-pro", name: "Beat the Pro", minutes: 9, cue: "Elbow under, wave goodbye",
      run: "Groups of 3 at one hoop. Make it: 1 point for the team. Miss it: 1 point for 'the Pro'. First to 7 wins, then switch spots.",
      levels: ["Green: 3 feet out", "Blue: 6 feet out", "Black: 9 feet, or weak-side spots"],
      points: ["Elbow under the ball, guide hand on the side", "Hold the follow-through until it lands", "Move closer if the form breaks"],
      equipment: "1 ball per 3 kids",
      diagram: { dur: 3, actors: [
        { k: "o", n: "1", f: [[0, 32, 24], [1, 32, 24]] },
        { k: "o", n: "2", f: [[0, 50, 30], [1, 50, 30]] },
        { k: "o", n: "3", f: [[0, 68, 24], [1, 68, 24]] },
        { k: "b", f: [[0, 50, 30], [0.45, 50, 11], [0.6, 52, 16], [0.8, 32, 24], [1, 50, 30]] },
      ] },
    },
    {
      key: "hot-spots", name: "Hot Spot Hustle", minutes: 8, cue: "Same shot every time",
      run: "Pairs, 45 seconds: shoot from the 5 close spots, partner rebounds and counts makes. Switch. Beat your own score next round.",
      levels: ["Green: any shot that goes in counts", "Blue: must hold the follow-through", "Black: must call the spot before shooting"],
      points: ["Feet set before the ball goes up", "Eyes on the rim, not the ball", "Your score only beats YOUR last score"],
      equipment: "1 ball per pair",
      diagram: { dur: 5, actors: [
        { k: "o", n: "S", f: [[0, 30, 18], [0.25, 36, 30], [0.5, 50, 34], [0.75, 64, 30], [1, 70, 18]] },
        { k: "o", n: "R", f: [[0, 50, 14], [1, 50, 14]] },
      ] },
    },
  ],
  "Lay-ups": [
    {
      key: "layup-race", name: "Lay-up Line Race", minutes: 9, cue: "Right, left, up",
      run: "Two lines, one on each side. Each make is a point for your line; count out loud. 60-second rounds, switch sides each round.",
      levels: ["Green: one step, no dribble", "Blue: two dribbles in", "Black: weak-hand side only"],
      points: ["Outside hand on that side", "Jump off the inside foot", "Aim for the top corner of the square"],
      equipment: "1 ball per line",
      diagram: { dur: 3, actors: [
        { k: "o", n: "", f: [[0, 80, 60], [0.6, 60, 18], [0.8, 56, 12], [1, 80, 60]] },
        { k: "o", n: "", f: [[0, 20, 60], [0.6, 40, 18], [0.8, 44, 12], [1, 20, 60]] },
        { k: "b", f: [[0, 80, 60], [0.6, 60, 18], [0.8, 52, 9], [1, 80, 60]] },
      ] },
    },
    {
      key: "mikan", name: "Mikan Challenge", minutes: 6, cue: "Catch it high",
      run: "One kid under the basket, 30 seconds: right-hand lay-up, catch, left-hand lay-up, keep going. Partner counts. Rotate.",
      levels: ["Green: ball can bounce once", "Blue: catch before it bounces", "Black: no bounce, beat your count"],
      points: ["Ball stays up high, chest or head", "Step across, alternate sides", "Use the backboard"],
      equipment: "1 ball per basket",
      diagram: { dur: 2.4, actors: [
        { k: "o", n: "", f: [[0, 42, 16], [0.5, 58, 16], [1, 42, 16]] },
        { k: "b", f: [[0, 42, 14], [0.25, 50, 8], [0.5, 58, 14], [0.75, 50, 8], [1, 42, 14]] },
      ] },
    },
  ],
  "Passing": [
    {
      key: "three-passes", name: "3 Passes to Score", minutes: 10, cue: "Step and snap",
      run: "3-on-2 keep-away in a box. Three passes in a row without a steal is a point. Defenders swap in every 60 seconds.",
      levels: ["Green: defenders hands behind backs", "Blue: normal defense", "Black: hold the ball 2 seconds max"],
      points: ["Fake a pass to make a pass", "Receiver shows target hands", "Pivot — no dribbling"],
      equipment: "1 ball, 4 cones per group",
      diagram: { dur: 4, cones: [[25, 30], [75, 30], [25, 80], [75, 80]], actors: [
        { k: "o", n: "1", f: [[0, 30, 36], [1, 30, 36]] },
        { k: "o", n: "2", f: [[0, 70, 36], [1, 70, 36]] },
        { k: "o", n: "3", f: [[0, 50, 74], [1, 50, 74]] },
        { k: "x", n: "", f: [[0, 45, 45], [0.33, 58, 50], [0.66, 40, 58], [1, 45, 45]] },
        { k: "x", n: "", f: [[0, 55, 62], [0.33, 45, 60], [0.66, 60, 52], [1, 55, 62]] },
        { k: "b", f: [[0, 30, 36], [0.25, 70, 36], [0.33, 70, 36], [0.58, 50, 74], [0.66, 50, 74], [0.91, 30, 36], [1, 30, 36]] },
      ] },
    },
    {
      key: "monkey", name: "Monkey in the Middle", minutes: 6, cue: "Fake it, make it",
      run: "Two passers, one defender in the middle. Keep it away for 30 seconds, then the defender swaps out.",
      levels: ["Green: bounce passes only", "Blue: any pass", "Black: passers can't move their feet"],
      points: ["Pivot to find space", "Pass away from the defender's hands", "Step toward the ball to catch"],
      equipment: "1 ball per 3 kids",
      diagram: { dur: 3, actors: [
        { k: "o", n: "", f: [[0, 25, 50], [1, 25, 50]] },
        { k: "o", n: "", f: [[0, 75, 50], [1, 75, 50]] },
        { k: "x", n: "", f: [[0, 45, 46], [0.5, 55, 54], [1, 45, 46]] },
        { k: "b", f: [[0, 25, 50], [0.45, 75, 58], [0.55, 75, 50], [1, 25, 50]] },
      ] },
    },
  ],
  "Dribbling": [
    {
      key: "sharks", name: "Sharks and Minnows", minutes: 8, cue: "Eyes up, fingertips",
      run: "Everyone dribbling in a box. Two sharks (no ball) try to knock balls out. Knocked out? Do 10 dribbles on the side and come back in.",
      levels: ["Green: walking only", "Blue: jogging", "Black: weak hand only"],
      points: ["Ball on the side away from the shark", "Head up to see the sharks", "Change speed to escape"],
      equipment: "1 ball each, 4 cones",
      diagram: { dur: 5, cones: [[15, 30], [85, 30], [15, 88], [85, 88]], actors: [
        { k: "o", n: "", f: [[0, 25, 40], [0.5, 70, 70], [1, 25, 40]] },
        { k: "o", n: "", f: [[0, 75, 40], [0.5, 30, 80], [1, 75, 40]] },
        { k: "o", n: "", f: [[0, 50, 80], [0.5, 60, 38], [1, 50, 80]] },
        { k: "x", n: "", f: [[0, 50, 55], [0.5, 40, 50], [1, 50, 55]] },
      ] },
    },
    {
      key: "red-light", name: "Red Light, Green Light", minutes: 6, cue: "Stop under control",
      run: "All dribbling on the baseline. 'Green light' go, 'red light' stop dead with the ball held. Moving or losing it? Back 3 steps.",
      levels: ["Green: strong hand", "Blue: switch hands on every green", "Black: weak hand only"],
      points: ["Knees bent to stop", "Ball low, beside the foot", "Eyes on the coach, not the ball"],
      equipment: "1 ball each",
      diagram: { dur: 4, actors: [
        { k: "o", n: "", f: [[0, 25, 88], [0.4, 25, 60], [0.6, 25, 60], [1, 25, 88]] },
        { k: "o", n: "", f: [[0, 50, 88], [0.4, 50, 56], [0.6, 50, 56], [1, 50, 88]] },
        { k: "o", n: "", f: [[0, 75, 88], [0.4, 75, 62], [0.6, 75, 62], [1, 75, 88]] },
        { k: "x", n: "C", f: [[0, 50, 20], [1, 50, 20]] },
      ] },
    },
  ],
};

/* Classic games — fixed so nobody sits out and nobody gets embarrassed. */
const CLASSICS = [
  {
    key: "knockout", name: "Knockout (with lives)", minutes: 8, cue: "Shoot, rebound, hustle",
    run: "One line at the free-throw line, two balls. Make it before the kid behind you does. Knocked out? You lose a life, not your turn — 3 lives, and everyone keeps playing.",
    levels: ["Green: shoot from 6 feet", "Blue: free-throw line", "Black: lay-up is the only follow-up shot"],
    points: ["Nobody sits — lives, not elimination", "Rebound fast, shoot close", "Cheer the kid who just got knocked"],
    equipment: "2 balls",
    diagram: { dur: 3, actors: [
      { k: "o", n: "1", f: [[0, 50, 36], [0.5, 50, 16], [1, 50, 36]] },
      { k: "o", n: "2", f: [[0, 50, 44], [1, 50, 36]] },
      { k: "o", n: "3", f: [[0, 50, 52], [1, 50, 44]] },
      { k: "b", f: [[0, 50, 36], [0.3, 50, 9], [0.5, 50, 16], [1, 50, 36]] },
    ] },
  },
  {
    key: "around-the-world", name: "Around the World", minutes: 8, cue: "Feet set, then shoot",
    run: "Five close spots in an arc. Make it to move to the next spot. Groups of 3 at a hoop, everyone shooting every 20 seconds.",
    levels: ["Green: 3 feet from the rim", "Blue: 6 feet", "Black: two makes in a row to move on"],
    points: ["Square your feet to the rim at every spot", "Same shot at every spot", "Count your spots, not anyone else's"],
    equipment: "1 ball per group",
    diagram: { dur: 5, actors: [
      { k: "o", n: "", f: [[0, 28, 14], [0.25, 34, 26], [0.5, 50, 30], [0.75, 66, 26], [1, 72, 14]] },
      { k: "b", f: [[0, 28, 14], [0.12, 46, 9], [0.25, 34, 26], [0.37, 50, 9], [0.5, 50, 30], [0.62, 52, 9], [0.75, 66, 26], [0.87, 54, 9], [1, 72, 14]] },
    ] },
  },
  {
    key: "horse", name: "P-I-G (short HORSE)", minutes: 7, cue: "Copy the shot",
    run: "Groups of 3. The leader picks a close shot; make it and everyone has to copy it. Miss a copy, take a letter. P-I-G is out — then you're the next leader.",
    levels: ["Green: shots inside 6 feet", "Blue: any lay-up or bank shot", "Black: weak hand allowed"],
    points: ["Leaders: pick shots everyone can make", "Every shot is form practice", "Being 'out' means you lead next"],
    equipment: "1 ball per group",
    diagram: { dur: 4, actors: [
      { k: "o", n: "L", f: [[0, 36, 20], [1, 36, 20]] },
      { k: "o", n: "", f: [[0, 60, 40], [0.5, 36, 20], [1, 60, 40]] },
      { k: "b", f: [[0, 36, 20], [0.25, 48, 9], [0.5, 36, 20], [0.75, 48, 9], [1, 36, 20]] },
    ] },
  },
  {
    key: "eleven", name: "11 (team 21)", minutes: 8, cue: "Score, then check",
    run: "2-on-2 to 11 at one hoop. Baskets count 2, free throw after each basket counts 1. Check the ball at the top after every score.",
    levels: ["Green: no defense on free throws", "Blue: normal", "Black: must pass before every shot"],
    points: ["Player-to-player defense only", "Everyone touches it before a shot (Black)", "Rotate partners every game"],
    equipment: "1 ball per hoop",
    diagram: { dur: 4, actors: [
      { k: "o", n: "1", f: [[0, 50, 50], [0.5, 40, 30], [1, 50, 50]] },
      { k: "o", n: "2", f: [[0, 70, 36], [0.5, 58, 16], [1, 70, 36]] },
      { k: "x", n: "", f: [[0, 50, 44], [0.5, 42, 26], [1, 50, 44]] },
      { k: "x", n: "", f: [[0, 66, 32], [0.5, 56, 20], [1, 66, 32]] },
      { k: "b", f: [[0, 50, 50], [0.3, 64, 26], [0.5, 58, 16], [0.7, 51, 9], [1, 50, 50]] },
    ] },
  },
];

/* The last games block — kids choose the rules (sandlot). */
const SANDLOT = {
  key: "sandlot", name: "Sandlot 3-on-3", minutes: 12, cue: "Your game, your rules",
  run: "Kids pick the game from the list and call their own fouls. Coach sets fair teams, then watches: who leads, who includes everyone.",
  levels: ["Green: every kid touches it before a shot", "Blue: normal rules", "Black: 3 passes before a shot"],
  points: ["Player-to-player defense only", "Kids settle arguments themselves first", "Note who includes others — it goes in the evaluation"],
  equipment: "Pinnies",
  diagram: { dur: 4, actors: [
    { k: "o", n: "1", f: [[0, 50, 60], [0.5, 46, 40], [1, 50, 60]] },
    { k: "o", n: "2", f: [[0, 25, 34], [0.5, 34, 16], [1, 25, 34]] },
    { k: "o", n: "3", f: [[0, 75, 34], [1, 75, 34]] },
    { k: "x", n: "", f: [[0, 50, 52], [0.5, 46, 34], [1, 50, 52]] },
    { k: "x", n: "", f: [[0, 30, 30], [0.5, 36, 22], [1, 30, 30]] },
    { k: "x", n: "", f: [[0, 70, 30], [1, 70, 30]] },
    { k: "b", f: [[0, 50, 60], [0.3, 28, 26], [0.5, 34, 16], [0.65, 48, 9], [1, 50, 60]] },
  ] },
};

const WATER = { key: "water", type: "water", name: "Water break", minutes: 2, cue: "Water, everybody",
  run: "Everyone drinks, even if they're not thirsty. Coach checks: anyone sore or hurting?", points: [], equipment: "Water bottles" };

const HUDDLE = { key: "huddle", type: "huddle", name: "Closing huddle", minutes: 3, cue: "Hands in",
  run: "Shout the Team Code together. Two kids share one thing a teammate did well. Hands in — 'Hard work!'", points: [], equipment: "" };

/* MISSIONS — every practice is a mission with its own name, a Team Code
 * the kids shout in the huddle, and one Mission Focus the coach corrects
 * all day. CourtCoach's own format. */
const MISSION_WORDS = {
  first: ["Thunder", "Shadow", "Rocket", "Iron", "Comet", "Lightning", "Stealth", "Titan", "Blaze", "Nova", "Storm", "Falcon"],
  // second word follows the day's focus
  "Shooting": ["Strike", "Bullseye", "Sharpshot"],
  "Lay-ups": ["Rise", "Liftoff", "Skywalk"],
  "Passing": ["Link", "Relay", "Network"],
  "Dribbling": ["Run", "Escape", "Getaway"],
  "Mixed": ["Surge", "Squad", "Signal"],
};

/* Team Codes: a short line to shout, and what it means. */
const TEAM_CODES = [
  { code: "Two hands, one bucket", means: "Point to the passer — every basket has two players in it." },
  { code: "Miss, reload", means: "Missed shot? Shoot the next one. That's courage." },
  { code: "Hustle is free", means: "Nobody needs talent to win the hustle." },
  { code: "Loudest for others", means: "Cheer loudest when a teammate scores." },
  { code: "Ears on, first time", means: "Listen the first time — it gives everyone more time to play." },
  { code: "Hand up, team up", means: "Help a teammate up off the floor before anything else." },
  { code: "My bad, get back", means: "Own the mistake out loud, then sprint back on defense." },
  { code: "First in, last out", means: "First to the huddle, last to stop trying." },
  { code: "Eyes and hands", means: "Shake hands and look people in the eye — refs, opponents, everyone." },
  { code: "Try hard, then harder", means: "Mistakes mean you're trying something hard. Try again." },
  { code: "Gym's better now", means: "Leave the gym better than you found it — everyone picks up balls." },
  { code: "Practice loud, play easy", means: "Practice hard so games feel easy." },
];

/* Mission Focus: the one basketball thing corrected all day. */
const EMPHASIS = {
  "Shooting": "Elbow under, hold the follow-through",
  "Lay-ups": "Right, left, up — inside foot",
  "Passing": "Step to the target, thumbs down",
  "Dribbling": "Eyes up, fingertips",
  "Mixed": "Move without the ball — get open",
};

/* One-line attitude / teammate note — picked in the evaluator. */
const ATTITUDE_LINES = [
  "Cheers for teammates",
  "Hustles on every play",
  "Listens the first time",
  "Quiet — needs drawing out",
  "Gets down after a miss",
  "Wants the ball every time",
  "Helps others without being asked",
  "Easily distracted",
];
