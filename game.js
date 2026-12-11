'use strict';
/* ============================================================
   STONE AGE TOSS — a prehistoric physics puzzle
   Original game. No external assets, no network requests.
   Drag from the stone (slingshot), release to throw, land the
   stone on the scary dinosaur. 10 levels, wind, moving beasts.
   ============================================================ */

// ---------- Arena & physics constants ----------
const W = 960;            // logical arena width
const H = 600;            // logical arena height
const GY = 560;           // ground line (y)
const ORB_R = 15;         // orb radius
const GRAVITY = 1300;     // px / s^2
const POWER_SCALE = 6.0;  // drag px -> launch px/s
const MAX_DRAG = 190;     // max slingshot pull (px)
const RESTITUTION = 0.5;  // bounce energy kept
const SETTLE_SPEED = 45;  // below this on a surface -> throw ends
const STEP = 1 / 120;     // fixed physics timestep

// ---------- Levels ----------
// walls: {x, y, w, h} axis-aligned rectangles (also platforms)
// targets: {x, y, r, move?: {axis:'x'|'y', amp, speed, phase}}
// wind: horizontal acceleration px/s^2 (negative = blows left)
const LEVELS = [
  {
    name: 'First Hunt',
    hint: 'Pull back from the stone, aim along the pebble trail, release to throw.',
    wind: 0, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 700, y: GY - 38, r: 38 }],
    walls: [],
  },
  {
    name: 'Over the Ridge',
    hint: 'A ridge blocks the low line. Arc the stone high over it.',
    wind: 10, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 750, y: GY - 38, r: 38 }],
    walls: [{ x: 430, y: 380, w: 24, h: 180 }],
  },
  {
    name: 'Running Prey',
    hint: 'The beast slides back and forth. Time your throw!',
    wind: 20, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 640, y: GY - 36, r: 36, move: { axis: 'x', amp: 110, speed: 1.4, phase: 0 } }],
    walls: [],
  },
  {
    name: 'Twin Beasts',
    hint: 'Two beasts — one on the ground, one up on the ledge. Either one wins.',
    wind: -15, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [
      { x: 600, y: GY - 34, r: 34 },
      { x: 830, y: 430, r: 34 },
    ],
    walls: [{ x: 760, y: 468, w: 140, h: 16 }],
  },
  {
    name: 'The Ravine',
    hint: 'Thread the stone through the narrow gap in the rocks.',
    wind: 30, throws: 4,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 780, y: GY - 36, r: 36 }],
    walls: [
      { x: 480, y: 190, w: 24, h: 205 },
      { x: 480, y: 465, w: 24, h: 95 },
    ],
  },
  {
    name: 'Storm Ridge',
    hint: 'A strong wind pushes right. Aim left of the ledge and let it carry.',
    wind: 120, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 780, y: 402, r: 36 }],
    walls: [{ x: 700, y: 440, w: 160, h: 16 }],
  },
  {
    name: 'The Pit',
    hint: 'The beast waits in a pit. Drop the stone in from above — no rolling in.',
    wind: -20, throws: 4,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 730, y: GY - 34, r: 34 }],
    walls: [
      { x: 640, y: 470, w: 24, h: 90 },
      { x: 820, y: 470, w: 24, h: 90 },
    ],
  },
  {
    name: 'Cliff Top',
    hint: 'The beast is way up on a high cliff. Give it a big, high arc.',
    wind: 40, throws: 3,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 700, y: 322, r: 36 }],
    walls: [{ x: 620, y: 360, w: 160, h: 16 }],
  },
  {
    name: 'Double Hunt',
    hint: 'A ridge, a moving beast, and steady wind — all at once.',
    wind: 60, throws: 4,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 700, y: GY - 34, r: 34, move: { axis: 'x', amp: 80, speed: 1.8, phase: 0 } }],
    walls: [{ x: 430, y: 400, w: 24, h: 160 }],
  },
  {
    name: 'The Great Hunt',
    hint: 'Through the ravine, onto a moving beast, against the wind. Bring it home.',
    wind: -80, throws: 5,
    thrower: { x: 170, y: GY - ORB_R },
    targets: [{ x: 760, y: GY - 34, r: 34, move: { axis: 'x', amp: 70, speed: 2.0, phase: 0 } }],
    walls: [
      { x: 520, y: 190, w: 24, h: 205 },
      { x: 520, y: 465, w: 24, h: 95 },
    ],
  },
];

// ---------- Save data ----------
const SAVE_KEY = 'utilityToss.v1';
const save = { best: 0, stars: new Array(LEVELS.length).fill(0), unlocked: 0, muted: false };
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.best === 'number') save.best = data.best;
    if (Array.isArray(data.stars)) data.stars.forEach((s, i) => { if (i < LEVELS.length) save.stars[i] = s | 0; });
    if (typeof data.unlocked === 'number') save.unlocked = Math.max(0, Math.min(LEVELS.length - 1, data.unlocked | 0));
    if (typeof data.muted === 'boolean') save.muted = data.muted;
  } catch (e) { /* fresh start on corrupt save */ }
}
function storeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage unavailable */ }
}

// ---------- Booth leaderboard (top 10, local only) ----------
// Separate key from the progress save; no network, no login, no Wi-Fi.
// A run is recorded when the player clears all 10 levels. The board is
// shown on the title screen and on the results screen so the next
// player in line can see the score to beat.
const LEADERBOARD_KEY = 'utilityToss.leaderboard.v2'; // v2: score formula changed (final-level multiplier)
const LEADERBOARD_MAX = 10;
let leaderboard = [];
function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data)) {
      leaderboard = data
        .filter((e) => e && typeof e.score === 'number' && typeof e.stars === 'number')
        .map((e) => ({ score: e.score, stars: e.stars, date: e.date || 0,
          name: typeof e.name === 'string' ? e.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() : '' }))
        .sort((a, b) => b.score - a.score || b.stars - a.stars || a.date - b.date)
        .slice(0, LEADERBOARD_MAX);
    }
  } catch (e) { /* fresh leaderboard on corrupt data */ }
}
function storeLeaderboard() {
  try { localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard)); } catch (e) { /* storage unavailable */ }
}
function addLeaderboardEntry(score, stars) {
  const entry = { score, stars, date: Date.now(), name: '' };
  leaderboard.push(entry);
  leaderboard.sort((a, b) => b.score - a.score || b.stars - a.stars || a.date - b.date);
  leaderboard = leaderboard.slice(0, LEADERBOARD_MAX);
  storeLeaderboard();
  return entry;
}
function fmtBoardDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch (e) { return ''; }
}
function leaderboardHTML() {
  if (leaderboard.length === 0) {
    return '<p class="board-empty">No scores yet — be the first to clear all 10 levels!</p>';
  }
  let rows = '';
  leaderboard.forEach((e, i) => {
    rows += '<div class="board-row' + (i === 0 ? ' first' : '') + '">' +
      '<span class="board-rank">' + (i + 1) + '</span>' +
      (e.name ? '<span class="board-name">' + e.name + '</span>' : '') +
      '<span class="board-score">' + e.score + '</span>' +
      '<span class="board-stars">★ ' + e.stars + '</span>' +
      '<span class="board-date">' + fmtBoardDate(e.date) + '</span></div>';
  });
  return rows;
}
function renderLeaderboards() {
  const titleEl = $('leaderboard-title');
  if (titleEl) titleEl.innerHTML = leaderboardHTML();
  const doneEl = $('leaderboard-done');
  if (doneEl) doneEl.innerHTML = leaderboardHTML();
}

// ---------- Booth quick reset ----------
// After a run ends, the next player must be able to start immediately,
// and an abandoned cabinet must return to the title screen on its own.
const DONE_IDLE_MS = 60000; // 60 s idle on the results screen -> title
let doneIdleTimer = null;
function clearDoneIdleTimer() {
  if (doneIdleTimer) { clearTimeout(doneIdleTimer); doneIdleTimer = null; }
}
function armDoneIdleTimer() {
  clearDoneIdleTimer();
  doneIdleTimer = setTimeout(() => {
    if (state === 'done') nextPlayer();
  }, DONE_IDLE_MS);
}
function nextPlayer() {
  // Fresh run for the next player: clear the previous run's scores.
  clearDoneIdleTimer();
  levelScores = new Array(LEVELS.length).fill(0);
  runStars = new Array(LEVELS.length).fill(0);
  runRecorded = false;
  recordedEntry = null;
  totalScore = 0;
  goTitle();
}

// ---------- Game state ----------
let state = 'title';            // title | levels | intro | playing | complete | failed | done
let levelIndex = 0;
let level = LEVELS[0];
let levelTime = 0;              // seconds since level (re)started; drives moving targets
let phase = 'aim';              // aim | flying | resolved
let throwsLeft = 3;
let throwsUsed = 0;
let levelScores = new Array(LEVELS.length).fill(0);
let runStars = new Array(LEVELS.length).fill(0); // stars earned THIS run (leaderboard fairness)
let runRecorded = false;        // this run already has a leaderboard entry
let recordedEntry = null;       // the entry object for this run (initials / score updates)
let totalScore = 0;
let throwStartTime = 0;         // levelTime when the winning throw was released
let winDist = 0;                // distance from beast center at win (for accuracy)
let muted = false;

const orb = { x: 170, y: GY - ORB_R, vx: 0, vy: 0, onSurface: false };
let dragging = false;
let dragVec = { x: 0, y: 0 };   // thrower - pointer (pull vector)
let dragLen = 0;

let particles = [];
let shakeT = 0, shakeMag = 0;
let flinchT = 0;              // seconds left of the hit dinosaur's flinch
let hitTarget = null;         // the target the stone landed on (for the flinch)

// ---------- Audio (WebAudio synth, no files) ----------
let audioCtx = null;
function ac() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted) return;
  const ctx = ac(); if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseWhoosh(dur, vol) {
  if (muted) return;
  const ctx = ac(); if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol || 0.22, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filt); filt.connect(g); g.connect(ctx.destination);
  src.start();
}
const sfx = {
  click() { tone(190, 0.06, 'triangle', 0.2, 110); tone(140, 0.05, 'sine', 0.12, 90, 0.02); }, // wooden knock
  throwIt() { noiseWhoosh(0.22, 0.2); tone(300, 0.18, 'sine', 0.1, 110); },
  bounce(v) { tone(85 + Math.min(60, v * 0.12), 0.1, 'sine', Math.min(0.22, 0.08 + v * 0.0003), 45); }, // low earthy thud
  win() { // warm drum taps + a low major triad
    [0, 0.16, 0.32].forEach((d) => tone(120, 0.14, 'sine', 0.25, 55, d));
    [392, 494, 587].forEach((f, i) => tone(f, 0.24, 'triangle', 0.14, null, 0.05 + i * 0.1));
  },
  lose() { tone(150, 0.5, 'sawtooth', 0.1, 55); },
  star() { tone(880, 0.12, 'triangle', 0.12); tone(1318, 0.16, 'triangle', 0.1, null, 0.09); },
  roar() { // the bonked beast complains
    tone(98, 0.55, 'sawtooth', 0.16, 52);
    tone(147, 0.45, 'square', 0.05, 73, 0.05);
    noiseWhoosh(0.4, 0.08);
  },
};

// ---------- Ambient music (synth loop, starts on first interaction) ----------
// Soft hand-drum pattern + sparse pentatonic flute. Very low volume,
// respects the mute toggle, no audio files.
let musicTimer = null;
let musicStep = 0;
const FLUTE_NOTES = [392, 440, 523, 587, 659, 587, 523, 440];
function musicTick() {
  if (muted || !audioCtx) return;
  const s = musicStep % 16;
  if (s % 4 === 0) tone(96, 0.16, 'sine', 0.10, 52);          // deep drum
  if (s === 6 || s === 14) tone(150, 0.09, 'sine', 0.05, 80); // off-beat tap
  if (s % 2 === 0 && Math.random() < 0.55) {                  // flute phrase
    const n = FLUTE_NOTES[(musicStep >> 1) % FLUTE_NOTES.length];
    tone(n, 0.42, 'triangle', 0.028, n * 1.005);
  }
  musicStep++;
}
function startMusic() {
  if (musicTimer || muted) return;
  if (!ac()) return;
  musicTimer = setInterval(musicTick, 265); // ~113 bpm eighth notes
}
function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

// ---------- Physics ----------
function targetPos(t, time) {
  if (!t.move) return { x: t.x, y: t.y };
  const off = t.move.amp * Math.sin(time * t.move.speed + (t.move.phase || 0));
  return t.move.axis === 'x' ? { x: t.x + off, y: t.y } : { x: t.x, y: t.y + off };
}

function collideCircleRect(b, w) {
  const cx = Math.max(w.x, Math.min(b.x, w.x + w.w));
  const cy = Math.max(w.y, Math.min(b.y, w.y + w.h));
  let dx = b.x - cx, dy = b.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= ORB_R * ORB_R) return null;
  let nx, ny;
  if (d2 < 0.0001) {
    // Center inside the rect: push out along the smallest penetration axis.
    const pl = b.x - w.x, pr = w.x + w.w - b.x;
    const pt = b.y - w.y, pb = w.y + w.h - b.y;
    const m = Math.min(pl, pr, pt, pb);
    if (m === pl) { nx = -1; ny = 0; b.x = w.x - ORB_R; }
    else if (m === pr) { nx = 1; ny = 0; b.x = w.x + w.w + ORB_R; }
    else if (m === pt) { nx = 0; ny = -1; b.y = w.y - ORB_R; }
    else { nx = 0; ny = 1; b.y = w.y + w.h + ORB_R; }
  } else {
    const d = Math.sqrt(d2);
    nx = dx / d; ny = dy / d;
    b.x = cx + nx * ORB_R;
    b.y = cy + ny * ORB_R;
  }
  const vn = b.vx * nx + b.vy * ny;
  let impact = 0;
  if (vn < 0) {
    impact = -vn;
    if (ny < -0.7 && impact < 70) {
      // Gentle landing on a top face: kill the normal velocity, roll with friction.
      b.vx -= vn * nx; b.vy -= vn * ny;
      b.vx *= 0.96;
      impact = 0;
    } else {
      b.vx -= (1 + RESTITUTION) * vn * nx;
      b.vy -= (1 + RESTITUTION) * vn * ny;
      b.vx *= 0.995;
    }
  }
  return { impact, top: ny < -0.7 };
}

// One fixed physics step. Returns {bounce, settled}.
function stepBody(b, dt, lv, t) {
  const ev = { bounce: 0, settled: false };
  b.vy += GRAVITY * dt;
  b.vx += lv.wind * dt;
  b.vx *= (1 - 0.06 * dt);
  b.vy *= (1 - 0.02 * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.onSurface = false;

  // Arena bounds
  if (b.x < ORB_R) { b.x = ORB_R; if (b.vx < 0) { ev.bounce = Math.max(ev.bounce, -b.vx); b.vx = -b.vx * RESTITUTION; } }
  if (b.x > W - ORB_R) { b.x = W - ORB_R; if (b.vx > 0) { ev.bounce = Math.max(ev.bounce, b.vx); b.vx = -b.vx * RESTITUTION; } }
  if (b.y < ORB_R) { b.y = ORB_R; if (b.vy < 0) { ev.bounce = Math.max(ev.bounce, -b.vy); b.vy = -b.vy * RESTITUTION; } }
  // Floor
  if (b.y > GY - ORB_R) {
    b.y = GY - ORB_R;
    if (b.vy > 0) {
      ev.bounce = Math.max(ev.bounce, b.vy);
      b.vy = -b.vy * RESTITUTION;
      b.vx *= 0.92;
      if (Math.abs(b.vy) < 60) b.vy = 0;
    }
    b.onSurface = true;
  }
  // Walls / platforms
  for (const w of lv.walls) {
    const res = collideCircleRect(b, w);
    if (res) {
      ev.bounce = Math.max(ev.bounce, res.impact);
      if (res.top) b.onSurface = true;
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  if (b.onSurface && speed < SETTLE_SPEED) {
    b.vx = 0; b.vy = 0;
    ev.settled = true;
  }
  return ev;
}

function checkWinAt(b, lv, t) {
  for (const tg of lv.targets) {
    const p = targetPos(tg, t);
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < tg.r + 6) return { target: tg, dist: d };
  }
  return null;
}

// Predict the flight path for the dotted aim preview.
function predictPath(vx, vy) {
  const pts = [];
  const b = { x: level.thrower.x, y: level.thrower.y, vx, vy, onSurface: false };
  const dt = 1 / 60;
  let t = levelTime;
  for (let i = 0; i < 110; i++) {
    const ev = stepBody(b, dt, level, t);
    t += dt;
    if (i % 2 === 0) pts.push({ x: b.x, y: b.y });
    if (ev.bounce > 0 || ev.settled || checkWinAt(b, level, t)) break;
  }
  return pts;
}

// ---------- Canvas ----------
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
let viewScale = 1; // css px -> logical px factor (for pointer mapping)

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(960 * dpr);
  canvas.height = Math.round(600 * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  viewScale = 960 / Math.max(1, rect.width);
}
window.addEventListener('resize', resizeCanvas);

// ---------- DOM helpers ----------
const $ = (id) => document.getElementById(id);
const screens = ['screen-title', 'screen-levels', 'screen-intro', 'screen-complete', 'screen-failed', 'screen-done', 'screen-attract'];
function showScreen(id) {
  for (const s of screens) $(s).classList.add('hidden');
  if (id) $(id).classList.remove('hidden');
}
let toastTimer = null;
function toast(msg, ms) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms || 1800);
}

function windLabel(w) {
  const a = Math.abs(w);
  const dir = w === 0 ? '' : (w > 0 ? ' →' : ' ←');
  if (a === 0) return 'Calm';
  if (a < 40) return 'Light' + dir;
  if (a < 90) return 'Steady' + dir;
  return 'Strong' + dir;
}

function updateHUD() {
  $('hud-level').textContent = (levelIndex + 1) + '/' + LEVELS.length;
  $('hud-score').textContent = totalScore;
  $('hud-best').textContent = Math.max(save.best, totalScore);
  $('hud-wind').textContent = windLabel(level.wind);
  let dots = '';
  for (let i = 0; i < level.throws; i++) {
    dots += '<span class="orb-dot' + (i < throwsLeft ? '' : ' spent') + '">●</span>';
  }
  $('hud-throws').innerHTML = dots;
  $('title-best').textContent = 'Best total score: ' + save.best;
}

// ---------- Particles ----------
function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 260) * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80,
      life: 0, maxLife: 0.6 + Math.random() * 0.5,
      size: 2 + Math.random() * 4, color,
    });
  }
}
function updateParticles(dt) {
  for (const p of particles) {
    p.life += dt;
    p.vy += 500 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  particles = particles.filter((p) => p.life < p.maxLife);
}

// ---------- Flow ----------
function resetOrb() {
  orb.x = level.thrower.x;
  orb.y = level.thrower.y;
  orb.vx = 0; orb.vy = 0; orb.onSurface = false;
  phase = 'aim';
  dragging = false;
  dragVec = { x: 0, y: 0 }; dragLen = 0;
}

function loadLevel(i) {
  levelIndex = i;
  level = LEVELS[i];
  levelTime = 0;
  throwsLeft = level.throws;
  throwsUsed = 0;
  hitTarget = null;
  flinchT = 0;
  resetOrb();
  updateHUD();
}

function showIntro(i) {
  clearDoneIdleTimer();
  loadLevel(i);
  state = 'intro';
  $('intro-num').textContent = i + 1;
  $('intro-name').textContent = level.name;
  $('intro-hint').textContent = level.hint;
  $('intro-wind').textContent = 'Wind: ' + windLabel(level.wind);
  $('intro-throws').textContent = level.throws + ' throws';
  showScreen('screen-intro');
}

function beginLevel() {
  state = 'playing';
  showScreen(null);
  updateHUD();
}

// Booth flow: Play drops straight into the level — first throw in under
// 5 seconds. Only levels that introduce a new mechanic keep the intro
// card; the rest get a non-blocking hint banner that fades on its own.
const INTRO_LEVELS = new Set([2, 4, 5, 9]); // moving prey, ravine, storm wind, final
let bannerTimer = null;
function showLevelBanner() {
  const el = $('level-banner');
  el.innerHTML = '<b>LEVEL ' + (levelIndex + 1) + ' — ' + level.name + '</b><span>' + level.hint + '</span>';
  el.classList.remove('hidden');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}
function startLevelFlow(i) {
  if (INTRO_LEVELS.has(i)) { showIntro(i); return; }
  clearDoneIdleTimer();
  loadLevel(i);
  beginLevel();
  showLevelBanner();
}
function freshRun() {
  levelScores = new Array(LEVELS.length).fill(0);
  runStars = new Array(LEVELS.length).fill(0);
  runRecorded = false;
  recordedEntry = null;
  totalScore = 0;
}

function starsFor(used, allowed) {
  if (used <= 1) return 3;
  if (used <= Math.ceil(allowed / 2)) return 2;
  return 1;
}

function levelScoreCalc(accuracyDist, targetR, throwsRemaining, elapsedSec) {
  const accuracy = Math.round(500 + 500 * Math.max(0, 1 - accuracyDist / (targetR + 6)));
  const throwBonus = 200 * throwsRemaining;
  // Honest time bonus: counted from level start, with an 8 s grace to read
  // the hint and line up the first throw.
  const timeBonus = Math.max(0, Math.round(300 - Math.max(0, elapsedSec - 8) * 12));
  // Final levels are worth more: x1.5 on levels 8-10.
  const mult = levelIndex >= 7 ? 1.5 : 1;
  const total = Math.round((accuracy + throwBonus + timeBonus) * mult);
  return { accuracy, throwBonus, timeBonus, mult, total };
}

function resolveWin(win) {
  phase = 'resolved';
  // The beast flinches: shake + flash + dizzy stars, drawn in drawTargets.
  hitTarget = win ? win.target : level.targets[0];
  flinchT = 1.4;
  const p = targetPos(hitTarget, levelTime);
  burst(p.x, p.y + hitTarget.r * 0.9, '#c9b18a', 16, 160); // dust at its feet
  burst(p.x, p.y, '#ffffff', 10, 220);                     // impact flash sparks
  const elapsed = levelTime; // from level start (see levelScoreCalc grace)
  const sc = levelScoreCalc(winDist, hitTarget.r, throwsLeft, elapsed);
  const stars = starsFor(throwsUsed, level.throws);
  runStars[levelIndex] = stars;
  levelScores[levelIndex] = sc.total;
  totalScore = levelScores.reduce((a, b) => a + b, 0);
  if (stars > save.stars[levelIndex]) save.stars[levelIndex] = stars;
  if (levelIndex + 1 < LEVELS.length && levelIndex + 1 > save.unlocked) save.unlocked = levelIndex + 1;
  if (totalScore > save.best) save.best = totalScore;
  storeSave();
  updateHUD();
  sfx.roar();
  sfx.win();
  setTimeout(() => sfx.star(), 420);
  burst(orb.x, orb.y, '#ff8c2e', 42, 300); // embers
  burst(orb.x, orb.y, '#ffcf5e', 24, 220);
  burst(orb.x, orb.y, '#7da05c', 18, 180); // leaves
  setTimeout(() => {
    state = 'complete';
    $('complete-stars').innerHTML =
      '<span>★</span>'.repeat(stars) + '<span class="dim">★</span>'.repeat(3 - stars);
    $('complete-name').textContent = level.name;
    $('score-accuracy').textContent = sc.accuracy;
    $('score-throws').textContent = sc.throwBonus;
    $('score-time').textContent = sc.timeBonus;
    $('score-mult-row').classList.toggle('hidden', sc.mult <= 1);
    $('score-level').textContent = sc.total;
    $('score-total').textContent = totalScore;
    $('btn-next').textContent = levelIndex + 1 < LEVELS.length ? 'Next level →' : 'See results →';
    showScreen('screen-complete');
  }, 750);
}

function resolveMiss() {
  if (throwsLeft > 0) {
    resetOrb();
    toast('Miss! ' + throwsLeft + (throwsLeft === 1 ? ' throw' : ' throws') + ' left');
    updateHUD();
  } else {
    phase = 'resolved';
    sfx.lose();
    setTimeout(() => {
      state = 'failed';
      $('failed-name').textContent = level.name;
      showScreen('screen-failed');
    }, 450);
  }
}

function showDone() {
  state = 'done';
  // Stars from THIS run only — never inherit a previous player's record.
  const totalStars = runStars.reduce((a, b) => a + b, 0);
  const maxStars = LEVELS.length * 3;
  const newBest = totalScore >= save.best && totalScore > 0;
  $('done-stars').innerHTML =
    '<span>★</span>'.repeat(Math.round((totalStars / maxStars) * 3)) +
    '<span class="dim">★</span>'.repeat(3 - Math.round((totalStars / maxStars) * 3));
  $('done-total').textContent = totalScore;
  $('done-best').textContent = save.best;
  $('done-newbest').classList.toggle('hidden', !newBest);
  // Record this run on the booth leaderboard exactly once. Replaying
  // level 10 and seeing results again updates the same entry instead
  // of adding a duplicate.
  if (totalScore > 0) {
    if (!runRecorded) {
      recordedEntry = addLeaderboardEntry(totalScore, totalStars);
      runRecorded = true;
    } else if (recordedEntry && leaderboard.includes(recordedEntry)) {
      recordedEntry.score = totalScore;
      recordedEntry.stars = totalStars;
      leaderboard.sort((a, b) => b.score - a.score || b.stars - a.stars || a.date - b.date);
      storeLeaderboard();
    }
  }
  const initialsEl = $('done-initials');
  if (initialsEl) initialsEl.value = recordedEntry ? recordedEntry.name : '';
  renderLeaderboards();
  showScreen('screen-done');
  armDoneIdleTimer();
}

function nextLevel() {
  if (levelIndex + 1 < LEVELS.length) startLevelFlow(levelIndex + 1);
  else showDone();
}

function buildLevelGrid() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'level-btn';
    b.disabled = i > save.unlocked;
    b.innerHTML =
      '<span class="lvl-num">' + (i + 1) + '</span>' +
      '<span class="lvl-stars">' + '★'.repeat(save.stars[i]) + '</span>' +
      '<span class="lvl-name" style="font-size:10px;color:#c4a06e">' + lv.name + '</span>';
    b.addEventListener('click', () => { sfx.click(); startLevelFlow(i); });
    grid.appendChild(b);
  });
}

function goTitle() {
  state = 'title';
  levelIndex = 0;
  level = LEVELS[0];
  levelTime = 0;
  clearDoneIdleTimer();
  freshRun(); // a fresh run starts at 0 — never carry the old run's total
  resetOrb();
  updateHUD();
  renderLeaderboards();
  showScreen('screen-title');
  armAttractTimer();
}

// ---------- Input (pointer = mouse + touch) ----------
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * viewScale,
    y: (e.clientY - rect.top) * viewScale,
  };
}

// Tablet-friendly grab: radius scales with the display so the stone is
// easy to grab on a small screen, and a drag may also start anywhere in
// the left half of the arena (relative pull) so the finger never covers
// the stone and a full-power pull stays on screen.
let dragAnchor = null; // pointer start for relative drags; null = absolute
function grabRadius() {
  return Math.max(110, Math.min(260, 72 * viewScale));
}
canvas.addEventListener('pointerdown', (e) => {
  noteActivity();
  if (state === 'attract') { exitAttract(); return; }
  if (state !== 'playing' || phase !== 'aim') return;
  const p = canvasPos(e);
  const d = Math.hypot(p.x - orb.x, p.y - orb.y);
  if (d <= grabRadius()) {
    dragAnchor = null; // classic slingshot from the stone
  } else if (p.x < W * 0.45) {
    dragAnchor = p; // relative pull from wherever the finger landed
  } else {
    return;
  }
  dragging = true;
  dragVec = { x: 0, y: 0 }; dragLen = 0;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  e.preventDefault();
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const p = canvasPos(e);
  const origin = dragAnchor || orb;
  let dx = origin.x - p.x;
  let dy = origin.y - p.y;
  const len = Math.hypot(dx, dy);
  if (len > MAX_DRAG) { dx = dx / len * MAX_DRAG; dy = dy / len * MAX_DRAG; }
  dragVec = { x: dx, y: dy };
  dragLen = Math.hypot(dx, dy);
  e.preventDefault();
});

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  dragAnchor = null;
  if (dragLen < 14) { dragVec = { x: 0, y: 0 }; dragLen = 0; return; }
  // Slingshot: velocity follows the pull vector.
  orb.vx = dragVec.x * POWER_SCALE;
  orb.vy = dragVec.y * POWER_SCALE;
  throwsLeft -= 1;
  throwsUsed += 1;
  throwStartTime = levelTime;
  acc = 0;
  phase = 'flying';
  sfx.throwIt();
  updateHUD();
  if (e) e.preventDefault();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', () => { dragging = false; dragAnchor = null; dragVec = { x: 0, y: 0 }; dragLen = 0; });

// ---------- Booth attract mode + global idle reset ----------
// An idle title screen starts a self-playing demo: ghost drag, stone
// arcs over, bonks the beast, repeat on another level, with a pulsing
// TAP TO PLAY. Any input exits to the title. Separately, 90 s without
// input anywhere else returns the cabinet to the title for the queue.
const ATTRACT_IDLE_MS = 9000;
const GLOBAL_IDLE_MS = 90000;
const ATTRACT_LEVELS = [0, 1, 3, 4, 5, 6, 7]; // static targets: demo throw always lands
let attractTimer = null;
let attractIdx = 0;
let attractPhase = 'aim'; // aim | flying | pause
let attractT = 0;
let attractVec = { x: 0, y: 0 };
let lastActivity = Date.now();

function noteActivity() {
  lastActivity = Date.now();
  if (state === 'title') armAttractTimer();
}
function armAttractTimer() {
  if (attractTimer) clearTimeout(attractTimer);
  attractTimer = setTimeout(() => { if (state === 'title') startAttract(); }, ATTRACT_IDLE_MS);
}
function findDemoThrow() {
  // Scan for a winning throw with the game's own physics.
  for (let a = 25; a <= 70; a += 2) {
    for (let p = 0.35; p <= 1.0; p += 0.02) {
      const len = p * MAX_DRAG;
      const rad = (a * Math.PI) / 180;
      const vx = Math.cos(rad) * len * POWER_SCALE;
      const vy = -Math.sin(rad) * len * POWER_SCALE;
      const b = { x: level.thrower.x, y: level.thrower.y, vx, vy, onSurface: false };
      let t = 0, won = false;
      for (let i = 0; i < 600; i++) {
        const ev = stepBody(b, STEP, level, t);
        t += STEP;
        if (checkWinAt(b, level, t)) { won = true; break; }
        if (ev.settled) break;
      }
      if (won) return { x: Math.cos(rad) * len, y: -Math.sin(rad) * len };
    }
  }
  return { x: 120, y: -120 };
}
function startAttract() {
  state = 'attract';
  attractIdx = 0;
  loadAttractLevel();
  showScreen('screen-attract');
}
function loadAttractLevel() {
  loadLevel(ATTRACT_LEVELS[attractIdx % ATTRACT_LEVELS.length]);
  attractVec = findDemoThrow();
  attractPhase = 'aim';
  attractT = 0;
  dragging = false;
  dragVec = { x: 0, y: 0 }; dragLen = 0;
  updateHUD();
}
function exitAttract() {
  dragging = false;
  goTitle();
}
function updateAttract(dt) {
  levelTime += dt;
  attractT += dt;
  if (attractPhase === 'aim') {
    // Ghost drag: pull vector eases out over ~1.2 s, then release.
    const k = Math.min(1, attractT / 1.2);
    const ease = 1 - Math.pow(1 - k, 3);
    dragging = true;
    dragVec = { x: attractVec.x * ease, y: attractVec.y * ease };
    dragLen = Math.hypot(dragVec.x, dragVec.y);
    if (k >= 1) {
      dragging = false;
      orb.vx = attractVec.x * POWER_SCALE;
      orb.vy = attractVec.y * POWER_SCALE;
      phase = 'flying';
      attractPhase = 'flying';
      attractT = 0;
      acc = 0;
    }
  } else if (attractPhase === 'flying') {
    orbAngle += dt * (1.5 + Math.abs(orb.vx) * 0.004) * (orb.vx >= 0 ? 1 : -1);
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 12) {
      const stepTime = levelTime - acc;
      const ev = stepBody(orb, STEP, level, stepTime);
      acc -= STEP;
      guard++;
      const win = checkWinAt(orb, level, stepTime + STEP);
      if (win) {
        hitTarget = win.target;
        flinchT = 1.4;
        const p = targetPos(hitTarget, levelTime);
        burst(p.x, p.y, '#ffcf5e', 26, 240);
        burst(orb.x, orb.y, '#ff8c2e', 30, 280);
        attractPhase = 'pause';
        attractT = 0;
        break;
      }
      if (ev.settled) { attractPhase = 'pause'; attractT = 0; break; }
    }
    if (attractT > 6) { attractPhase = 'pause'; attractT = 0; }
  } else if (attractPhase === 'pause') {
    if (attractT > 1.6) {
      attractIdx += 1;
      loadAttractLevel();
    }
  }
}

// ---------- Rendering ----------
// Small dark fern fronds at the ground line (fixed positions, no flicker).
function drawFern(x, baseY) {
  for (let i = -2; i <= 2; i++) {
    const ang = i * 0.38;
    const len = 30 - Math.abs(i) * 4;
    const tipX = x + Math.sin(ang) * len;
    const tipY = baseY - Math.cos(ang) * len;
    ctx.beginPath();
    ctx.moveTo(x - 3, baseY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(x + 3, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

// A hanging vine from the top edge, with a few leaves.
function drawVine(x, y0, len) {
  ctx.strokeStyle = 'rgba(42, 61, 30, 0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.quadraticCurveTo(x + 14, y0 + len * 0.5, x - 6, y0 + len);
  ctx.stroke();
  ctx.fillStyle = '#33502a';
  const leafPts = [[x + 8, y0 + len * 0.3], [x - 2, y0 + len * 0.55], [x + 6, y0 + len * 0.8]];
  for (const [lx, ly] of leafPts) {
    ctx.beginPath(); ctx.ellipse(lx, ly, 7, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

// Per-level sky palettes: the hunt travels from afternoon to night.
// Keyframes at levels 1 / 4 / 7 / 10, interpolated between.
const SKY_KEYS = [
  { at: 0, stops: ['#3a2a4a', '#9a5426', '#e08a2e', '#f0a83e'], sunY: 150, sun: '#ffe3a0', starA: 0 },
  { at: 3, stops: ['#2e1a2e', '#7a3b1e', '#c96a24', '#e08a2e'], sunY: 185, sun: '#ffd98a', starA: 0.08 },
  { at: 6, stops: ['#1d1430', '#5c2a20', '#9a4a1e', '#c96a24'], sunY: 240, sun: '#ffb060', starA: 0.35 },
  { at: 9, stops: ['#0d0f26', '#33203a', '#6a3420', '#9a5426'], sunY: 320, sun: '#ff8c4a', starA: 0.8 },
];
function hexLerp(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',') + ')';
}
function skyPalette() {
  const i = levelIndex;
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let s = 0; s < SKY_KEYS.length - 1; s++) {
    if (i >= SKY_KEYS[s].at && i <= SKY_KEYS[s + 1].at) { a = SKY_KEYS[s]; b = SKY_KEYS[s + 1]; break; }
  }
  const k = b.at === a.at ? 0 : (i - a.at) / (b.at - a.at);
  return {
    stops: a.stops.map((c, j) => hexLerp(c, b.stops[j], k)),
    sunY: a.sunY + (b.sunY - a.sunY) * k,
    sun: hexLerp(a.sun, b.sun, k),
    starA: a.starA + (b.starA - a.starA) * k,
  };
}

function drawBackground() {
  const pal = skyPalette();
  // Sky over a prehistoric jungle valley, shifting toward night.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.stops[0]);
  g.addColorStop(0.45, pal.stops[1]);
  g.addColorStop(0.75, pal.stops[2]);
  g.addColorStop(1, pal.stops[3]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Stars fade in on the later levels.
  if (pal.starA > 0.02) {
    ctx.fillStyle = 'rgba(245, 240, 220,' + (0.75 * pal.starA).toFixed(2) + ')';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 137) % W;
      const sy = (i * 89) % 300;
      const tw = 0.6 + 0.4 * Math.sin(levelTime * 2 + i);
      ctx.globalAlpha = tw;
      ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Low sun, right side, sinking as levels progress.
  const sg = ctx.createRadialGradient(790, pal.sunY, 6, 790, pal.sunY, 150);
  sg.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  sg.addColorStop(0.35, 'rgba(255, 170, 80, 0.45)');
  sg.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(790, pal.sunY, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(790, pal.sunY, 40, 0, Math.PI * 2); ctx.fill();

  // Volcano silhouette, left side, with crater glow and a faint smoke plume.
  ctx.fillStyle = '#241420';
  ctx.beginPath();
  ctx.moveTo(10, GY);
  ctx.lineTo(105, 350);
  ctx.lineTo(132, 318);
  ctx.lineTo(150, 342);
  ctx.lineTo(168, 316);
  ctx.lineTo(196, 352);
  ctx.lineTo(290, GY);
  ctx.closePath();
  ctx.fill();
  const cg = ctx.createRadialGradient(150, 330, 2, 150, 330, 42);
  cg.addColorStop(0, 'rgba(255, 120, 30, 0.5)');
  cg.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(150, 330, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 180, 0.16)';
  for (let i = 0; i < 4; i++) {
    const sy = 300 - i * 26 - ((levelTime * 12 + i * 40) % 26);
    const sx = 150 + i * 10 - ((levelTime * 6) % 20);
    ctx.beginPath(); ctx.arc(sx, sy, 12 + i * 4, 0, Math.PI * 2); ctx.fill();
  }

  // Distant jungle canopy silhouettes along the horizon.
  ctx.fillStyle = '#1c2412';
  ctx.beginPath();
  ctx.moveTo(0, GY);
  const bumps = [[0, 520], [90, 492], [210, 516], [330, 488], [470, 514], [590, 490], [720, 518], [850, 496], [960, 514]];
  for (let i = 1; i < bumps.length; i++) {
    const [bx, by] = bumps[i];
    const [px, py] = bumps[i - 1];
    ctx.quadraticCurveTo((px + bx) / 2, by - 46, bx, by);
  }
  ctx.lineTo(W, GY);
  ctx.closePath();
  ctx.fill();

  // Faint warm motes drifting in the dusk air.
  ctx.fillStyle = 'rgba(245, 205, 130, 0.10)';
  for (let x = 40; x < W; x += 80) {
    for (let y = 40; y < GY - 20; y += 80) {
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Wind as drifting dust streaks.
  if (level.wind !== 0) {
    const dir = level.wind > 0 ? 1 : -1;
    const spd = 30 + Math.abs(level.wind) * 0.9;
    const off = (levelTime * spd * dir) % 120;
    ctx.strokeStyle = 'rgba(240, 210, 150, 0.20)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let row = 0; row < 4; row++) {
      const y = 90 + row * 110;
      for (let x = -120; x < W + 120; x += 120) {
        const sx = x + off;
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 34 * dir, y);
        ctx.stroke();
      }
    }
  }

  // Ground: dark earth.
  const gg = ctx.createLinearGradient(0, GY, 0, H);
  gg.addColorStop(0, '#2e2013');
  gg.addColorStop(1, '#17100a');
  ctx.fillStyle = gg;
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = '#c98a3d';
  ctx.fillRect(0, GY, W, 3);
  ctx.fillStyle = 'rgba(201, 138, 61, 0.15)';
  ctx.fillRect(0, GY + 3, W, 10);

  // Ferns and rocks along the ground line.
  ctx.fillStyle = '#14100a';
  drawFern(300, GY); drawFern(520, GY); drawFern(880, GY);
  ctx.fillStyle = '#241a10';
  ctx.beginPath(); ctx.ellipse(180, GY + 2, 22, 8, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(640, GY + 2, 16, 6, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(905, GY + 2, 26, 9, 0, Math.PI, 0); ctx.fill();

  // Hanging vines at the top edges.
  drawVine(46, 0, 96); drawVine(104, 0, 70);
  drawVine(902, 0, 104); drawVine(846, 0, 64);
}

function drawWalls() {
  for (const w of level.walls) {
    // Rough rock formation: dark brown-grey body, warm top edge, speckles.
    ctx.fillStyle = '#4a3b2a';
    roundRect(w.x, w.y, w.w, w.h, 6);
    ctx.fill();
    ctx.fillStyle = '#7a6248';
    ctx.fillRect(w.x, w.y, w.w, 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    const n = Math.floor((w.w * w.h) / 900);
    for (let i = 0; i < n; i++) {
      const sx = w.x + 6 + ((i * 37) % Math.max(8, w.w - 12));
      const sy = w.y + 10 + ((i * 53) % Math.max(8, w.h - 16));
      ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(232, 179, 75, 0.35)';
    ctx.lineWidth = 1.5;
    roundRect(w.x, w.y, w.w, w.h, 6);
    ctx.stroke();
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Four-point star (for the dizzy stars circling a bonked beast).
function drawStar4(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// Menacing T-Rex, drawn in code, facing left (toward the thrower).
// Local origin at the feet; ~84 units tall at scale 1. flinch > 0 while
// the beast is reeling from a hit: shake + white flash + dizzy stars.
function drawDino(p, r, time, flinch) {
  const s = r / 38;
  const footY = p.y + r * 0.98;
  const breathe = 1 + 0.015 * Math.sin(time * 2.2);
  const tailSway = Math.sin(time * 1.6) * 2.5;
  ctx.save();
  ctx.translate(p.x, footY);
  ctx.scale(s, s * breathe);
  if (flinch > 0) ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3);

  // --- tail (sways gently) ---
  ctx.fillStyle = '#26262b';
  ctx.beginPath();
  ctx.moveTo(8, -58);
  ctx.quadraticCurveTo(34, -62, 52, -46 + tailSway);
  ctx.quadraticCurveTo(62, -36 + tailSway, 60, -30 + tailSway);
  ctx.quadraticCurveTo(44, -34, 28, -40);
  ctx.quadraticCurveTo(14, -44, 10, -44);
  ctx.closePath();
  ctx.fill();

  // --- spiky ridges along the back ---
  ctx.fillStyle = '#141417';
  const spikes = [[-30, -64], [-20, -69], [-10, -69], [0, -65], [10, -59]];
  for (const [sx, sy] of spikes) {
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy + 4);
    ctx.lineTo(sx, sy - 8);
    ctx.lineTo(sx + 5, sy + 4);
    ctx.closePath();
    ctx.fill();
  }

  // --- back leg (darker, behind) ---
  ctx.fillStyle = '#232327';
  ctx.beginPath();
  ctx.moveTo(2, -38); ctx.lineTo(14, -38); ctx.lineTo(13, -4); ctx.lineTo(4, -4);
  ctx.closePath(); ctx.fill();
  // --- front leg ---
  ctx.fillStyle = '#2e2e34';
  ctx.beginPath();
  ctx.moveTo(-16, -36); ctx.lineTo(-5, -36); ctx.lineTo(-6, -4); ctx.lineTo(-17, -4);
  ctx.closePath(); ctx.fill();
  // --- feet with bone claws pointing left ---
  ctx.fillStyle = '#2e2e34';
  ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(2, -6); ctx.lineTo(2, 0); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(16, -6); ctx.lineTo(16, 0); ctx.lineTo(2, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0c8';
  for (const cx of [-18, -12, -6, 4, 10, 16]) {
    ctx.beginPath(); ctx.moveTo(cx, -4); ctx.lineTo(cx - 6, -1); ctx.lineTo(cx, 1); ctx.closePath(); ctx.fill();
  }

  // --- body ---
  ctx.fillStyle = '#2e2e34';
  ctx.beginPath();
  ctx.ellipse(-4, -46, 25, 19, -0.12, 0, Math.PI * 2);
  ctx.fill();
  // --- lighter belly ---
  ctx.fillStyle = '#55555f';
  ctx.beginPath();
  ctx.ellipse(-9, -38, 17, 10, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // --- tiny arm, two claws ---
  ctx.strokeStyle = '#232327';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -44); ctx.lineTo(-29, -36); ctx.stroke();
  ctx.fillStyle = '#e8e0c8';
  ctx.beginPath(); ctx.moveTo(-29, -36); ctx.lineTo(-34, -34); ctx.lineTo(-29, -32); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-29, -36); ctx.lineTo(-33, -30); ctx.lineTo(-28, -30); ctx.closePath(); ctx.fill();

  // --- neck ---
  ctx.fillStyle = '#2e2e34';
  ctx.beginPath();
  ctx.moveTo(-26, -58); ctx.lineTo(-32, -72); ctx.lineTo(-20, -76); ctx.lineTo(-14, -60);
  ctx.closePath(); ctx.fill();

  // --- head: upper jaw / skull ---
  ctx.fillStyle = '#33333a';
  ctx.beginPath();
  ctx.moveTo(-58, -70);   // snout tip
  ctx.lineTo(-52, -82);   // brow
  ctx.lineTo(-34, -84);   // skull top
  ctx.lineTo(-22, -78);   // back of skull
  ctx.lineTo(-22, -68);   // jaw hinge
  ctx.lineTo(-40, -64);   // mouth line
  ctx.lineTo(-52, -66);   // under snout
  ctx.closePath();
  ctx.fill();
  // --- mouth interior (dark red) ---
  ctx.fillStyle = '#4a0d0d';
  ctx.beginPath();
  ctx.moveTo(-50, -65); ctx.lineTo(-28, -63); ctx.lineTo(-24, -56); ctx.lineTo(-42, -56);
  ctx.closePath(); ctx.fill();
  // --- lower jaw, dropped open ---
  ctx.fillStyle = '#2a2a30';
  ctx.beginPath();
  ctx.moveTo(-54, -58); ctx.lineTo(-38, -54); ctx.lineTo(-24, -52); ctx.lineTo(-22, -58); ctx.lineTo(-36, -62);
  ctx.closePath(); ctx.fill();
  // --- teeth: white triangles, upper hanging down, lower pointing up ---
  ctx.fillStyle = '#f5f0dc';
  for (const tx of [-52, -46, -40, -34]) {
    ctx.beginPath(); ctx.moveTo(tx - 2.5, -64); ctx.lineTo(tx + 2.5, -64); ctx.lineTo(tx, -58); ctx.closePath(); ctx.fill();
  }
  for (const tx of [-48, -42, -36]) {
    ctx.beginPath(); ctx.moveTo(tx - 2, -56); ctx.lineTo(tx + 2, -56); ctx.lineTo(tx, -61); ctx.closePath(); ctx.fill();
  }

  // --- glowing eye + angry brow ---
  const eyeGlow = ctx.createRadialGradient(-36, -77, 1, -36, -77, 10);
  eyeGlow.addColorStop(0, 'rgba(255, 90, 30, 0.85)');
  eyeGlow.addColorStop(1, 'rgba(255, 90, 30, 0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath(); ctx.arc(-36, -77, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5a1e';
  ctx.beginPath(); ctx.ellipse(-36, -77, 3.6, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(-36, -77, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#141417';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-42, -82); ctx.lineTo(-30, -79); ctx.stroke();

  // --- white impact flash while reeling ---
  if (flinch > 0.9) {
    const fa = ((flinch - 0.9) / 0.5) * 0.4;
    const fg = ctx.createRadialGradient(-30, -60, 2, -30, -60, 55);
    fg.addColorStop(0, 'rgba(255,255,255,' + fa.toFixed(2) + ')');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(-30, -60, 55, 0, Math.PI * 2); ctx.fill();
  }
  // --- dizzy stars circling the head ---
  if (flinch > 0) {
    for (let i = 0; i < 3; i++) {
      const a = time * 7 + i * (Math.PI * 2 / 3);
      const sx = -36 + Math.cos(a) * 15;
      const sy = -92 + Math.sin(a) * 5;
      drawStar4(sx, sy, 4.5, '#ffd75e');
    }
  }
  ctx.restore();
}

function drawTargets(time) {
  for (const tg of level.targets) {
    const p = targetPos(tg, time);
    const flinch = (hitTarget === tg && flinchT > 0) ? flinchT : 0;
    const footY = p.y + tg.r * 0.98;
    // faint warm glow under the beast so the landing spot stays obvious
    const glow = ctx.createRadialGradient(p.x, footY, 4, p.x, footY, tg.r * 1.6);
    glow.addColorStop(0, 'rgba(255, 140, 46, 0.30)');
    glow.addColorStop(1, 'rgba(255, 140, 46, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, footY, tg.r * 1.6, 0, Math.PI * 2); ctx.fill();
    // thin ember ring on the ground beneath its feet
    ctx.strokeStyle = 'rgba(255, 160, 60, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, footY + 2, tg.r * 1.05, tg.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    drawDino(p, tg.r, time, flinch);
    // motion ghost for moving targets
    if (tg.move && tg.move.axis === 'x') {
      ctx.strokeStyle = 'rgba(255, 160, 60, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(tg.x - tg.move.amp, footY);
      ctx.lineTo(tg.x + tg.move.amp, footY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

// The caveman thrower, drawn in code, standing left of the slab.
// Poses: idle bob, leans into the drag, arm follows through in flight,
// both arms up celebrating while the beast reels.
function drawCaveman() {
  const t = level.thrower;
  const celebrate = flinchT > 0;
  const hop = celebrate ? Math.abs(Math.sin(levelTime * 10)) * 7 : 0;
  const bob = Math.sin(levelTime * 2.4) * 1.6;
  const lean = dragging ? (dragLen / MAX_DRAG) * 0.16 : 0;
  const x = t.x - 58;
  const feetY = GY - hop;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(-lean);
  ctx.translate(0, bob * 0.4);

  const skin = '#c98a5a';
  const skinDark = '#a96f42';
  const fur = '#6a4a2a';
  const furDark = '#4e3520';

  // legs + feet
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(-9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -34); ctx.lineTo(13, -4); ctx.stroke();
  ctx.fillStyle = skinDark;
  ctx.beginPath(); ctx.ellipse(-6, -2, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16, -2, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();

  // back arm
  ctx.strokeStyle = skinDark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (celebrate) { ctx.moveTo(-6, -62); ctx.lineTo(-22, -86); }
  else { ctx.moveTo(-6, -62); ctx.lineTo(-16, -40); }
  ctx.stroke();

  // fur tunic (one-shoulder, spotted)
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-14, -70);
  ctx.lineTo(12, -64);
  ctx.lineTo(16, -30);
  ctx.lineTo(8, -36);
  ctx.lineTo(2, -29);
  ctx.lineTo(-5, -37);
  ctx.lineTo(-12, -30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = furDark;
  for (const [px, py, pr] of [[-6, -56, 4], [6, -48, 5], [-2, -40, 3.5], [9, -60, 3]]) {
    ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.7, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // shoulder strap
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-12, -70); ctx.lineTo(12, -52); ctx.stroke();

  // head: skin, heavy brow, wild hair, beard
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2, -82, 15, 0, Math.PI * 2); ctx.fill();
  // beard
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.moveTo(-9, -78);
  ctx.quadraticCurveTo(2, -60, 14, -76);
  ctx.quadraticCurveTo(10, -68, 3, -67);
  ctx.quadraticCurveTo(-5, -68, -9, -78);
  ctx.fill();
  // hair tufts
  ctx.fillStyle = '#2e2013';
  for (const [hx, hy, hr] of [[-10, -90, 8], [0, -96, 9], [11, -91, 8], [14, -82, 6]]) {
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
  }
  // bone hair tie
  ctx.strokeStyle = '#f5ead2';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(8, -100); ctx.lineTo(18, -106); ctx.stroke();
  ctx.fillStyle = '#f5ead2';
  ctx.beginPath(); ctx.arc(8, -100, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, -106, 3, 0, Math.PI * 2); ctx.fill();
  // eye + brow (determined when aiming, happy when celebrating)
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(9, -84, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e2013';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (celebrate) { ctx.moveTo(3, -90); ctx.quadraticCurveTo(9, -93, 15, -90); }
  else { ctx.moveTo(3, -91); ctx.lineTo(15, -88); }
  ctx.stroke();
  // grin
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (celebrate) ctx.arc(7, -74, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  else { ctx.moveTo(4, -73); ctx.lineTo(12, -74); }
  ctx.stroke();

  // throwing arm: reaches to the stone while aiming, follows through
  // in flight, punches the sky on a bonk.
  ctx.strokeStyle = skin;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(8, -64);
  if (celebrate) {
    ctx.lineTo(26, -92);
  } else if (phase === 'flying') {
    ctx.lineTo(34, -78);
  } else if (dragging) {
    const hx = (t.x - dragVec.x * 0.28) - x;
    const hy = (t.y - dragVec.y * 0.28) - feetY;
    ctx.quadraticCurveTo(24, -52, hx, hy);
  } else {
    ctx.quadraticCurveTo(26, -56, 40, -48);
  }
  ctx.stroke();
  // hand
  ctx.fillStyle = skin;
  const hand = celebrate ? [26, -92] : phase === 'flying' ? [34, -78]
    : dragging ? [(t.x - dragVec.x * 0.28) - x, (t.y - dragVec.y * 0.28) - feetY] : [40, -48];
  ctx.beginPath(); ctx.arc(hand[0], hand[1], 5, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

function drawThrower() {
  const t = level.thrower;
  // flat-topped rock slab to throw from
  ctx.fillStyle = '#4a3b2a';
  roundRect(t.x - 48, GY - 8, 96, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7a6248';
  ctx.fillRect(t.x - 48, GY - 8, 96, 4);
  // small pebbles around the slab
  ctx.fillStyle = '#8a7a68';
  ctx.beginPath(); ctx.arc(t.x - 58, GY - 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(t.x + 56, GY - 2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(t.x + 66, GY - 4, 3.5, 0, Math.PI * 2); ctx.fill();

  drawCaveman();

  if (phase === 'aim' || phase === 'resolved') {
    // leather sling band while dragging
    if (dragging && dragLen > 4) {
      ctx.strokeStyle = 'rgba(240, 220, 180, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(t.x - 14, GY - 4);
      ctx.lineTo(t.x - dragVec.x * 0.28, t.y - dragVec.y * 0.28);
      ctx.moveTo(t.x + 14, GY - 4);
      ctx.lineTo(t.x - dragVec.x * 0.28, t.y - dragVec.y * 0.28);
      ctx.stroke();
    }
    drawOrb(orb.x, orb.y, 1);
    if (dragging) {
      // power gauge ring around the stone
      const frac = dragLen / MAX_DRAG;
      const col = frac < 0.5 ? '#7da05c' : frac < 0.8 ? '#f5c15c' : '#ff6b4a';
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(orb.x, orb.y, ORB_R + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.beginPath(); ctx.arc(orb.x, orb.y, ORB_R + 10, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f5ead2';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(frac * 100) + '%', orb.x, orb.y - ORB_R - 18);
    }
  }
}

// Rough stone: fixed lumpy outline so it never flickers, speckles + cracks.
// orbAngle (below, updated in the main loop) gives it a slow tumble in flight.
const STONE_VERTS = [1.0, 0.88, 1.06, 0.92, 1.08, 0.9, 1.03, 0.86, 1.0];
let orbAngle = 0;

function drawOrb(x, y, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(orbAngle);
  const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, ORB_R + 2);
  g.addColorStop(0, '#a08b74');
  g.addColorStop(0.5, '#7a6752');
  g.addColorStop(1, '#4a3d2e');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < STONE_VERTS.length; i++) {
    const a = (i / STONE_VERTS.length) * Math.PI * 2;
    const r = ORB_R * STONE_VERTS[i];
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // speckles
  ctx.fillStyle = 'rgba(40, 30, 20, 0.55)';
  const speck = [[-6, -3, 2], [4, -6, 1.6], [6, 4, 2.2], [-2, 7, 1.5], [0, -1, 1.3]];
  for (const [sx, sy, sr] of speck) { ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); }
  // cracks
  ctx.strokeStyle = 'rgba(35, 26, 18, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-2, 5); ctx.lineTo(3, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(5, -4); ctx.stroke();
  // light catch on the top-left edge
  ctx.strokeStyle = 'rgba(245, 230, 200, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, ORB_R - 2, Math.PI * 0.9, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawTrajectory() {
  if (!dragging || dragLen < 8) return;
  const vx = dragVec.x * POWER_SCALE;
  const vy = dragVec.y * POWER_SCALE;
  const pts = predictPath(vx, vy);
  // Show the first ~75% of the flight, fading out — enough to aim,
  // not enough to make static levels trivial.
  const shown = Math.min(pts.length, Math.max(4, Math.floor(pts.length * 0.75)));
  for (let i = 0; i < shown; i++) {
    const p = pts[i];
    const a = 0.9 * (1 - i / shown) + 0.05;
    ctx.fillStyle = 'rgba(240, 217, 168, ' + a.toFixed(2) + ')'; // tiny pebbles / dust motes
    ctx.beginPath(); ctx.arc(p.x, p.y, i % 4 === 0 ? 4 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles() {
  for (const p of particles) {
    const a = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFlyingOrb() {
  if (phase !== 'flying') return;
  drawOrb(orb.x, orb.y, 1);
  // dust puffs trail behind the stone (spawned in the main loop)
}

function render() {
  ctx.save();
  if (shakeT > 0) {
    const m = shakeMag * (shakeT / 0.18);
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  drawBackground();
  drawWalls();
  drawTargets(levelTime);
  drawTrajectory();
  drawThrower();
  drawFlyingOrb();
  drawParticles();
  ctx.restore();
}

// ---------- Main loop ----------
let lastTs = 0;
let acc = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (shakeT > 0) shakeT -= dt;
  if (flinchT > 0) flinchT -= dt;
  updateParticles(dt);

  if (state === 'attract') updateAttract(dt);
  // Global booth idle reset: abandoned mid-level/intro/results -> title.
  if (state !== 'title' && state !== 'attract' && Date.now() - lastActivity > GLOBAL_IDLE_MS) {
    goTitle();
  }

  if (state === 'playing') {
    levelTime += dt;
    if (phase === 'flying') {
      // dust puffs trailing the stone + a slow tumble
      if (Math.random() < 0.4) {
        particles.push({
          x: orb.x - orb.vx * 0.02, y: orb.y - orb.vy * 0.02,
          vx: (Math.random() - 0.5) * 30, vy: -15 - Math.random() * 30,
          life: 0, maxLife: 0.45 + Math.random() * 0.25,
          size: 2 + Math.random() * 3, color: '#d9c39a',
        });
      }
      orbAngle += dt * (1.5 + Math.abs(orb.vx) * 0.004) * (orb.vx >= 0 ? 1 : -1);
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 12) {
        const stepTime = levelTime - acc;
        const ev = stepBody(orb, STEP, level, stepTime);
        acc -= STEP;
        guard++;
        if (ev.bounce > 140) {
          sfx.bounce(ev.bounce);
          burst(orb.x, orb.y + ORB_R - 2, '#c9b18a', 5, 120); // dust puff
          if (ev.bounce > 320) { shakeMag = Math.min(8, ev.bounce / 70); shakeT = 0.18; }
        }
        const win = checkWinAt(orb, level, stepTime + STEP);
        if (win) { winDist = win.dist; resolveWin(win); break; }
        if (ev.settled) { resolveMiss(); break; }
      }
    }
  }
  render();
}

// ---------- Buttons & keys ----------
$('btn-play').addEventListener('click', () => { sfx.click(); freshRun(); startLevelFlow(0); });
$('btn-levels').addEventListener('click', () => { sfx.click(); buildLevelGrid(); state = 'levels'; showScreen('screen-levels'); });
$('btn-levels-back').addEventListener('click', () => { sfx.click(); goTitle(); });
$('btn-start-level').addEventListener('click', () => { sfx.click(); beginLevel(); });
$('btn-next').addEventListener('click', () => { sfx.click(); nextLevel(); });
$('btn-replay').addEventListener('click', () => { sfx.click(); loadLevel(levelIndex); beginLevel(); showLevelBanner(); });
$('btn-complete-menu').addEventListener('click', () => { sfx.click(); goTitle(); });
$('btn-retry').addEventListener('click', () => { sfx.click(); loadLevel(levelIndex); beginLevel(); showLevelBanner(); });
$('btn-failed-menu').addEventListener('click', () => { sfx.click(); goTitle(); });
$('btn-again').addEventListener('click', () => {
  sfx.click();
  clearDoneIdleTimer();
  freshRun();
  startLevelFlow(0);
});
$('btn-next-player').addEventListener('click', () => { sfx.click(); nextPlayer(); });
$('btn-done-menu').addEventListener('click', () => { sfx.click(); goTitle(); });
$('btn-menu').addEventListener('click', () => { sfx.click(); goTitle(); });

function toggleMute() {
  muted = !muted;
  save.muted = muted;
  storeSave();
  $('btn-mute').textContent = muted ? '🔇' : '🔊';
  if (muted) stopMusic();
  else { sfx.click(); startMusic(); }
}
$('btn-mute').addEventListener('click', toggleMute);

document.addEventListener('keydown', (e) => {
  noteActivity();
  if (state === 'attract') { exitAttract(); return; }
  if (state === 'done') armDoneIdleTimer(); // any keypress resets the booth idle countdown
  if (e.key === 'm' || e.key === 'M') toggleMute();
  else if (e.key === 'Escape') { if (state !== 'title') goTitle(); }
  else if ((e.key === 'r' || e.key === 'R') && state === 'playing') { loadLevel(levelIndex); beginLevel(); showLevelBanner(); }
  else if (e.key === 'Enter' && state === 'intro') { beginLevel(); }
});

// Any tap resets the idle countdowns; a tap during attract exits it.
document.addEventListener('pointerdown', () => {
  noteActivity();
  startMusic(); // first interaction unlocks audio (autoplay policy)
  if (state === 'attract') exitAttract();
  if (state === 'done') armDoneIdleTimer();
});

// Optional 3-letter initials for the booth leaderboard entry.
$('done-initials').addEventListener('input', (e) => {
  noteActivity();
  const clean = e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
  e.target.value = clean;
  if (recordedEntry && leaderboard.includes(recordedEntry)) {
    recordedEntry.name = clean;
    storeLeaderboard();
    renderLeaderboards();
  }
});

// ---------- Debug / test API (harmless in production) ----------
window.UT = {
  get state() { return state; },
  get levelIndex() { return levelIndex; },
  get score() { return totalScore; },
  get throwsLeft() { return throwsLeft; },
  get leaderboard() { return leaderboard.slice(); },
  get doneIdleMs() { return DONE_IDLE_MS; },
  get doneIdleArmed() { return doneIdleTimer !== null; },
  get attractPhase() { return attractPhase; },
  get runStars() { return runStars.slice(); },
  startAttract, exitAttract, showDone, goTitle, startLevelFlow,
  debugSetRun(total, stars) { totalScore = total; runStars = stars.slice(); },
  levels: LEVELS,
  startLevel(i) {
    loadLevel(i);
    state = 'playing';
    showScreen(null);
    updateHUD();
  },
  aimFrom(angleDeg, powerFrac) {
    const len = Math.max(0, Math.min(1, powerFrac)) * MAX_DRAG;
    const a = (angleDeg * Math.PI) / 180;
    return { vx: Math.cos(a) * len * POWER_SCALE, vy: -Math.sin(a) * len * POWER_SCALE };
  },
  simulate(vx, vy) {
    const b = { x: level.thrower.x, y: level.thrower.y, vx, vy, onSurface: false };
    let t = 0;
    for (let i = 0; i < 5 * 120; i++) {
      const ev = stepBody(b, STEP, level, t);
      t += STEP;
      const win = checkWinAt(b, level, t);
      if (win) return { won: true, x: b.x, y: b.y, t, dist: win.dist };
      if (ev.settled) return { won: false, x: b.x, y: b.y, t, settled: true };
    }
    return { won: false, x: b.x, y: b.y, t, timeout: true };
  },
};

// ---------- Init ----------
loadSave();
loadLeaderboard();
muted = save.muted;
$('btn-mute').textContent = muted ? '🔇' : '🔊';
resizeCanvas();
loadLevel(0);
state = 'title';
showScreen('screen-title');
updateHUD();
renderLeaderboards();
armAttractTimer();
requestAnimationFrame(loop);
