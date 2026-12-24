/* Ludo Stars engine: rules, board, tokens, dice, computer player.
   Two players: red (seat 0) and yellow (seat 1). Rules use fixed board cells
   [row, col]; only drawing goes through view(), which turns the board so the
   person holding the phone always starts bottom left. games/ludo-online.js drives
   online matches through window.ludoApi. */
'use strict';

const CELL = 40;
const MAIN_PATH = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0]
];
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Each colour's yard is the corner its start square touches.
const ALL_COLORS = {
  red:    { start: 0,  hex: '#ef2f45', dark: '#a30f22', light: '#ff8490', tint: '#ffd9dd', home: [[7,1],[7,2],[7,3],[7,4],[7,5]],      entry: [7,0],  yardRect: [0,0], yard: [[1.3,1.3],[1.3,3.7],[3.7,1.3],[3.7,3.7]] },
  green:  { start: 13, hex: '#16b45c', dark: '#08733a', light: '#6fe6a3', tint: '#cff5df', home: [[1,7],[2,7],[3,7],[4,7],[5,7]],      entry: [0,7],  yardRect: [0,9], yard: [[1.3,10.3],[1.3,12.7],[3.7,10.3],[3.7,12.7]] },
  yellow: { start: 26, hex: '#ffb700', dark: '#b06f00', light: '#ffe07a', tint: '#fff0c2', home: [[7,13],[7,12],[7,11],[7,10],[7,9]], entry: [7,14], yardRect: [9,9], yard: [[10.3,10.3],[10.3,12.7],[12.7,10.3],[12.7,12.7]] },
  blue:   { start: 39, hex: '#2384ff', dark: '#0a4bab', light: '#84bcff', tint: '#d3e6ff', home: [[13,7],[12,7],[11,7],[10,7],[9,7]], entry: [14,7], yardRect: [9,0], yard: [[10.3,1.3],[10.3,3.7],[12.7,1.3],[12.7,3.7]] }
};
const COLORS = { red: ALL_COLORS.red, yellow: ALL_COLORS.yellow };
const TURN_MS = 30000;

const S = {
  mode: null,
  difficulty: 'medium',
  players: [],
  turn: 0,
  dice: null,
  phase: 'idle',         // idle | roll | anim | move | over
  consecSix: 0,
  validMoves: [],
  animating: false,
  timer: null,
  deadline: 0,
  // --- Online (Quick-Match) state, driven by games/ludo-online.js ---
  online: false,
  mySeat: null,          // 0 = red (host, starts), 1 = yellow (guest)
  applyingRemote: false  // true while replaying the opponent's action
};
let gameId = 0, viewSeat = 0;

const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const fx = window.AxFx || new Proxy({}, { get: () => () => ({ x: 0, y: 0, s: 1 }) });
const calm = !!(window.AxFx && AxFx.calm);
const wait = ms => new Promise(r => setTimeout(r, ms));
// Runs later, unless a new game has started in the meantime.
const later = (fn, ms) => { const id = gameId; setTimeout(() => { if (id === gameId) fn(); }, ms); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Sound ---------- */
let audioCtx = null;
let soundOn = localStorage.getItem('ludo_sound') !== 'off';
function ac() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function beep(freq, dur, type, vol, when, slideTo) {
  if (!soundOn) return;
  try {
    const ctx = ac(), osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + (when || 0);
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || .12, t);
    gain.gain.exponentialRampToValueAtTime(.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) {}
}
const sfx = {
  roll: () => { for (let i = 0; i < 7; i++) beep(150 + Math.random() * 190, .045, 'square', .07, i * .075 + Math.random() * .02); },
  land: () => beep(120, .1, 'triangle', .2),
  move: s => beep(420 + (s || 0) * 55, .07, 'triangle', .13),
  six: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, .13, 'triangle', .12, i * .07)); },
  out: () => beep(300, .25, 'triangle', .15, 0, 900),
  capture: () => { beep(520, .5, 'sawtooth', .1, 0, 90); beep(110, .2, 'square', .13); },
  home: () => { [660, 880, 1100, 1320].forEach((f, i) => beep(f, .16, 'triangle', .12, i * .08)); },
  turn: () => { beep(520, .08, 'sine', .09); beep(780, .1, 'sine', .09, .08); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, .22, 'triangle', .13, i * .14)); },
  no: () => beep(200, .22, 'triangle', .1, 0, 120)
};
function paintSound() { $('soundBtn').innerHTML = window.ic ? ic(soundOn ? 'speaker-high' : 'speaker-slash') : ''; }
$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('ludo_sound', soundOn ? 'on' : 'off');
  paintSound();
  if (soundOn) sfx.turn();
});
$('menuBtn').addEventListener('click', () => { if (!S.animating) showMenu(); });
paintSound();

/* ---------- Board ---------- */
function mk(tag, attrs, parent) {
  const node = document.createElementNS(svgNS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
}
// Board cell -> cell on screen, turned so this phone's player is bottom left.
const view = ([r, c]) => viewSeat === 1 ? [c, 14 - r] : [14 - c, r];
const mid = cell => { const [r, c] = view(cell); return { x: c * CELL + 20, y: r * CELL + 20 }; };
function starPath(cx, cy, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * .48 : r, a = -Math.PI / 2 + i * Math.PI / 5;
    d += (i ? 'L' : 'M') + (cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}
// Which side of the centre a colour comes home on, as seen on this phone.
function homeSide(color) {
  const p = mid(ALL_COLORS[color].home[4]);
  return { dx: Math.sign(Math.round(p.x - 300)), dy: Math.sign(Math.round(p.y - 300)) };
}

function buildBoard() {
  const svg = $('board');
  svg.innerHTML = `<defs>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3690"/><stop offset="1" stop-color="#2a1d5e"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="cup" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#f0b429"/></radialGradient>
    ${Object.entries(ALL_COLORS).map(([k, c]) => `
      <linearGradient id="g-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.light}"/><stop offset=".45" stop-color="${c.hex}"/><stop offset="1" stop-color="${c.dark}"/></linearGradient>
      <linearGradient id="y-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.light}"/><stop offset=".3" stop-color="${c.hex}"/><stop offset="1" stop-color="${c.hex}"/></linearGradient>`).join('')}
  </defs>`;
  mk('rect', { width: 600, height: 600, rx: 20, fill: 'url(#plate)' }, svg);

  for (const [key, c] of Object.entries(ALL_COLORS)) {
    const [r0, c0] = c.yardRect, a = mid([r0, c0]), b = mid([r0 + 5, c0 + 5]);
    const x = Math.min(a.x, b.x) - 20, y = Math.min(a.y, b.y) - 20;
    const g = mk('g', { 'data-yard': key }, svg);
    mk('rect', { x: x + 4, y: y + 4, width: 232, height: 232, rx: 24, fill: `url(#y-${key})` }, g);
    mk('rect', { x: x + 4, y: y + 4, width: 232, height: 80, rx: 24, fill: 'url(#shine)', opacity: .55 }, g);
    mk('rect', { x: x + 27, y: y + 31, width: 186, height: 186, rx: 26, fill: c.dark, opacity: .55 }, g);
    mk('rect', { x: x + 27, y: y + 27, width: 186, height: 186, rx: 26, fill: '#fffdf6' }, g);
    for (const cell of c.yard) {
      const p = mid(cell);
      mk('circle', { cx: p.x, cy: p.y + 2, r: 23, fill: c.dark, opacity: .35 }, g);
      mk('circle', { cx: p.x, cy: p.y, r: 23, fill: c.tint, stroke: c.hex, 'stroke-width': 4 }, g);
    }
  }

  const square = (cell, fill) => {
    const p = mid(cell);
    mk('rect', { x: p.x - 18.5, y: p.y - 17, width: 37, height: 37, rx: 8, fill: '#1b1145', opacity: .4 }, svg);
    return mk('rect', { x: p.x - 18.5, y: p.y - 18.5, width: 37, height: 37, rx: 8, fill }, svg);
  };
  const startOf = i => Object.keys(ALL_COLORS).find(k => ALL_COLORS[k].start === i);
  MAIN_PATH.forEach((cell, i) => {
    const s = startOf(i), p = mid(cell);
    square(cell, s ? `url(#g-${s})` : '#fffaf0');
    if (s) mk('path', { d: starPath(p.x, p.y, 13), fill: '#fff' }, svg);
    else if (SAFE.has(i)) mk('path', { d: starPath(p.x, p.y + .5, 13), fill: '#ffe39a', stroke: '#c98a12', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
  });
  for (const [key, c] of Object.entries(ALL_COLORS)) {
    c.home.forEach(cell => square(cell, `url(#g-${key})`));
    // Arrow on the last common square, pointing up this colour's home lane.
    const p = mid(c.entry), side = homeSide(key), a = Math.atan2(-side.dy, -side.dx) * 180 / Math.PI;
    mk('path', { d: 'M-8,-10 L10,0 L-8,10 L-3,0 Z', fill: c.hex, stroke: c.hex, 'stroke-width': 3, 'stroke-linejoin': 'round', transform: `translate(${p.x},${p.y}) rotate(${a})` }, svg);
  }

  // Home: four triangles and the star everyone is racing to.
  mk('rect', { x: 240, y: 240, width: 120, height: 120, rx: 10, fill: '#fff' }, svg);
  for (const key of Object.keys(ALL_COLORS)) {
    const { dx, dy } = homeSide(key), q = dx ? [[300 + dx * 58, 242], [300 + dx * 58, 358]] : [[242, 300 + dy * 58], [358, 300 + dy * 58]];
    mk('polygon', { points: [...q, [300, 300]].map(p => p.join(',')).join(' '), fill: `url(#g-${key})`, stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
  }
  mk('circle', { cx: 300, cy: 300, r: 18, fill: 'url(#cup)', stroke: '#fff', 'stroke-width': 3 }, svg);
  mk('path', { d: starPath(300, 300, 11), fill: '#c47f08' }, svg);

  mk('g', { id: 'highlightLayer' }, svg);
  mk('g', { id: 'tokenLayer' }, svg);
}

/* ---------- Tokens ---------- */
function tokenPos(color, pos, i) {
  if (pos < 0) return mid(COLORS[color].yard[i]);
  if (pos <= 50) return mid(MAIN_PATH[(COLORS[color].start + pos) % 52]);
  if (pos <= 55) return mid(COLORS[color].home[pos - 51]);
  // Home: the four stand side by side in their own triangle.
  const { dx, dy } = homeSide(color), o = (i - 1.5) * 17;
  return { x: 300 + dx * 44 + (dx ? 0 : o), y: 300 + dy * 44 + (dy ? 0 : o) + 4, scale: .5 };
}
const place = (x, y, s) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`;
const PIN = 'M0,13 C-5,4 -15,-3 -15,-14 A15,15 0 1 1 15,-14 C15,-3 5,4 0,13 Z';
function pawn(color, parent) {
  const c = ALL_COLORS[color];
  mk('path', { d: PIN, fill: 'none', stroke: '#24124f', 'stroke-width': 6, 'stroke-linejoin': 'round' }, parent); // stands out on its own colour
  mk('path', { d: PIN, fill: `url(#g-${color})`, stroke: '#fff', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, parent);
  mk('circle', { cx: 0, cy: -14, r: 8.6, fill: '#fff' }, parent);
  mk('circle', { cx: 0, cy: -14, r: 5.8, fill: c.hex }, parent);
  mk('ellipse', { cx: -5, cy: -22.500, rx: 5, ry: 2.6, fill: '#fff', opacity: .75, transform: 'rotate(-28 -5 -22.5)' }, parent);
}
const tokenEls = {};
const tokenEl = (color, i) => tokenEls[color + '-' + i];
function buildTokens() {
  const layer = $('tokenLayer');
  layer.innerHTML = '';
  Object.keys(tokenEls).forEach(k => delete tokenEls[k]);
  S.players.forEach((p, seat) => {
    for (let i = 0; i < 4; i++) {
      const g = mk('g', { class: 'tk', 'data-color': p.color, 'data-idx': i }, layer);
      mk('ellipse', { cx: 0, cy: 12, rx: 12, ry: 4.5, fill: '#120a30', opacity: .35 }, g);
      mk('circle', { class: 'tk-ring', r: 21, cy: 3, fill: 'rgba(255,255,255,.55)', stroke: COLORS[p.color].dark, 'stroke-width': 4 }, g);
      const inner = mk('g', { class: 'tk-in' }, g);
      pawn(p.color, inner);
      tokenEls[p.color + '-' + i] = g;
      if (!calm && inner.animate) inner.animate([{ transform: 'translateY(-70px) scale(.2)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 420, delay: 60 * i + 120 * seat, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
    }
  });
  renderTokens(true);
}

const STACK = { 2: [[-8, 0], [8, 0]], 3: [[-9, 3], [9, 3], [0, -7]], 4: [[-9, 4], [9, 4], [-9, -7], [9, -7]] };
function renderTokens(instant) {
  const at = new Map(), spots = [];
  for (const p of S.players) p.tokens.forEach((pos, i) => {
    const q = tokenPos(p.color, pos, i), spot = { ...q, scale: q.scale || 1, g: tokenEl(p.color, i) };
    spots.push(spot);
    if (pos >= 0 && pos < 56) { const k = Math.round(q.x) + ',' + Math.round(q.y); at.set(k, (at.get(k) || []).concat(spot)); }
  });
  for (const group of at.values()) {
    if (group.length < 2) continue;
    const off = STACK[Math.min(4, group.length)];
    group.forEach((s, k) => { const o = off[k % off.length]; s.x += o[0]; s.y += o[1]; s.scale = .72; });
  }
  for (const s of spots) {
    if (!s.g) continue;
    s.g.style.transition = instant ? 'none' : '';
    s.g.style.transform = place(s.x, s.y, s.scale);
  }
  updateMovable();
  renderBars();
}
// Tokens lower on the screen stand in front. Done between moves only: re-adding an element stops its slide.
function sortTokens() {
  const layer = $('tokenLayer'), y = g => +(/, (-?[\d.]+)px/.exec(g.style.transform) || [0, 0])[1];
  const now = [...layer.children], want = now.slice().sort((a, b) => y(a) - y(b));
  if (want.some((g, i) => g !== now[i])) want.forEach(g => layer.appendChild(g));
}

const isMe = seat => S.online ? seat === S.mySeat : !!S.players[seat] && !S.players[seat].isAI;
function updateMovable() {
  const layer = $('highlightLayer'), p = cur();
  document.querySelectorAll('.tk.movable, .tk.opp-pick').forEach(t => t.classList.remove('movable', 'opp-pick'));
  layer.innerHTML = '';
  // Online: the tokens the opponent is choosing between right now.
  if (S.online && S.phase === 'move' && !S.animating && p && !isMe(S.turn)) for (const m of S.validMoves) tokenEl(p.color, m.token)?.classList.add('opp-pick');
  const mine = S.phase === 'move' && !S.animating && p && isMe(S.turn);
  $('board').classList.toggle('pick', !!mine);
  if (!mine) return;
  for (const m of S.validMoves) {
    const g = tokenEl(p.color, m.token), q = tokenPos(p.color, m.to, m.token);
    if (g) g.classList.add('movable');
    if (m.to < 56) mk('rect', { class: 'ld-goal', x: q.x - 18.500, y: q.y - 18.500, width: 37, height: 37, rx: 8, fill: 'none', stroke: COLORS[p.color].hex, 'stroke-width': 4 }, layer);
    else mk('circle', { class: 'ld-goal', cx: 300, cy: 300, r: 24, fill: 'none', stroke: '#fff', 'stroke-width': 5 }, layer);
  }
}
// Any tap near a glowing token counts, so small tokens are easy to hit on a phone.
$('board').addEventListener('click', e => {
  if (S.phase !== 'move' || S.animating || !isMe(S.turn)) return;
  const r = $('board').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 600, y = (e.clientY - r.top) / r.height * 600;
  const p = cur();
  let best = null, dist = Math.max(46, 24 * 600 / r.width);
  for (const m of S.validMoves) {
    const t = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(tokenEl(p.color, m.token).style.transform);
    const d = t ? Math.hypot(x - t[1], y - (t[2] - 8)) : 999;
    if (d < dist) { dist = d; best = m; }
  }
  if (best) executeMove(p, best);
});
const onScreen = (color, pos, i) => { const q = tokenPos(color, pos, i); return fx.at($('board'), q.x, q.y, 600, 600); };

/* ---------- Rules ---------- */
function cur() { return S.players[S.turn]; }
function trackIdxOf(color, pos) { return (COLORS[color].start + pos) % 52; }
function enemiesAt(trackIdx, forColor) {
  const out = [];
  for (const p of S.players) {
    if (p.color === forColor) continue;
    p.tokens.forEach((pos, i) => { if (pos >= 0 && pos <= 50 && trackIdxOf(p.color, pos) === trackIdx) out.push({ color: p.color, idx: i }); });
  }
  return out;
}
const enemyBlockadeAt = (trackIdx, forColor) => enemiesAt(trackIdx, forColor).length >= 2;
function getValidMoves(player, dice) {
  const moves = [];
  player.tokens.forEach((pos, i) => {
    if (pos === 56) return;
    if (pos === -1) {
      if (dice === 6 && !enemyBlockadeAt(COLORS[player.color].start, player.color)) moves.push({ token: i, from: -1, to: 0 });
      return;
    }
    const to = pos + dice;
    if (to > 56) return;
    for (let s = 1; s <= Math.min(dice, 50 - pos); s++) if (enemyBlockadeAt(trackIdxOf(player.color, pos + s), player.color)) return;
    moves.push({ token: i, from: pos, to });
  });
  return moves;
}

/* ---------- Turns ---------- */
function startTurn(again) {
  if (S.phase === 'over') return;
  const player = cur(), mine = isMe(S.turn);
  S.dice = null;
  S.phase = 'roll';
  $('stage').classList.remove('asking');
  S.validMoves = [];
  sortTokens();
  moveDice();
  renderBars();
  updateMovable();
  setStatus(mine ? (again ? 'Roll again!' : 'Tap the dice') : (player.isAI ? 'Thinking…' : 'Rolling…'));
  $('stage').classList.toggle('ready', mine);
  startTimer();
  if (mine) { sfx.turn(); if (S.mode !== 'local') fx.buzz(18); }
  if (player.isAI) later(aiRoll, 600 + Math.random() * 500);
}

function onDiceClick() {
  if (S.phase !== 'roll' || S.animating || !isMe(S.turn)) return;
  if (S.online) {
    // Dice must be HOST-AUTHORITATIVE: both clients have to agree on the
    // value, and letting each client roll its own would also let either
    // side bias its rolls. The host generates every value; the guest asks
    // the host for one and waits for the broadcast.
    if (window.onlineMode_ludo) { $('stage').classList.add('asking'); window.onlineMode_ludo.requestRoll(); }
    return;
  }
  doRoll(1 + Math.floor(Math.random() * 6));
}

function doRoll(value) {
  if (S.phase !== 'roll') return;
  const id = gameId;
  stopTimer();
  S.dice = value;
  S.phase = 'anim';
  $('stage').classList.remove('ready', 'asking');
  sfx.roll();
  rollDiceVisual(value, () => {
    if (id !== gameId || S.phase === 'over') return;
    const c = fx.centre($('stage')), player = cur();
    sfx.land();
    if (value === 6) {
      S.consecSix++;
      sfx.six();
      fx.flash(c.x, c.y, { color: '#ffd56b', size: 80 });
      fx.ring(c.x, c.y, { size: 66 });
      fx.burst(c.x, c.y, { count: 22, shape: 'mix', speed: 260, size: 5 });
      if (S.consecSix < 3) fx.text('SIX!', c.x, c.y - 52, { size: 32 });
    } else fx.burst(c.x, c.y + 18, { count: 6, colors: ['#fff', '#d6caff'], speed: 90, size: 3, life: .4 });
    if (S.consecSix >= 3) {
      log(`<b>${esc(player.name)}</b> rolled three 6s in a row — turn forfeited! 😬`);
      setStatus('Three sixes, turn lost!');
      sfx.no();
      S.consecSix = 0;
      later(endTurn, 1100);
      return;
    }
    const moves = S.validMoves = getValidMoves(player, value);
    if (!moves.length) {
      log(`<b>${esc(player.name)}</b> rolled <b>${value}</b> — no valid moves.`);
      setStatus('No move');
      later(endTurn, 850);
      return;
    }
    S.phase = 'move';
    updateMovable();
    if (player.isAI) { startTimer(); later(aiMove, 450 + Math.random() * 450); return; }
    setStatus(isMe(S.turn) ? 'Pick a token' : 'Choosing…');
    startTimer();
    // Only one thing to do: do it. (Tokens on the same square are the same choice.)
    if (isMe(S.turn) && new Set(moves.map(m => m.from)).size === 1) {
      const move = moves[0];
      later(() => { if (S.phase === 'move' && S.validMoves[0] === move) executeMove(player, move); }, 420);
    }
  });
}

// Slides a captured token back along the squares it came from.
async function runHome(color, idx, fromPos) {
  const g = tokenEl(color, idx), steps = [];
  for (let p = fromPos; p >= 0; p--) { const q = tokenPos(color, p, idx); steps.push({ transform: place(q.x, q.y, .85) }); }
  const h = tokenPos(color, -1, idx), end = place(h.x, h.y, 1);
  steps.push({ transform: end });
  g.style.transition = 'none';
  g.style.transform = end;
  if (calm || !g.animate) return;
  const ms = Math.min(850, 260 + fromPos * 24);
  g.animate(steps, { duration: ms, easing: 'ease-in' });
  await wait(ms);
}

async function executeMove(player, move) {
  if (S.phase !== 'move' || S.animating || !move) return;
  const id = gameId, gone = () => id !== gameId;
  // Online: report our own move so the peer replays the identical one.
  // Ludo movement is deterministic given (seat, token, dice), so only the
  // chosen token crosses the wire. `applyingRemote` stops a replayed move
  // from echoing back.
  if (S.online && !S.applyingRemote && window.onlineMode_ludo) window.onlineMode_ludo.reportMove(move);
  stopTimer();
  S.animating = true;
  S.phase = 'anim';
  updateMovable();

  const g = tokenEl(player.color, move.token), inner = g.querySelector('.tk-in'), col = COLORS[player.color], pal = [col.light, col.hex, '#ffffff'];
  $('tokenLayer').appendChild(g); // the moving token goes in front
  const hop = (h, ms) => { if (!calm && inner.animate) inner.animate([{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(-${h}px) scale(1.12)` }, { transform: 'translateY(0) scale(1)' }], { duration: ms, easing: 'ease-out' }); };

  if (move.from === -1) {
    player.tokens[move.token] = 0;
    renderTokens();
    g.style.transition = 'transform .36s ease-out';
    hop(46, 380);
    sfx.out();
    log(`<b>${esc(player.name)}</b> brought a token out! 🚀`);
    await wait(380);
    if (gone()) return;
    const p = onScreen(player.color, 0, move.token);
    fx.ring(p.x, p.y, { color: col.hex, size: 46 });
    fx.burst(p.x, p.y, { colors: pal, count: 16, speed: 190, shape: 'mix' });
  } else {
    for (let s = 1; s <= move.to - move.from; s++) {
      player.tokens[move.token] = move.from + s;
      renderTokens();
      hop(15, 145);
      sfx.move(s);
      await wait(155);
      if (gone()) return;
      const p = onScreen(player.color, move.from + s, move.token);
      fx.burst(p.x, p.y + 6 * p.s, { colors: [col.light, '#fff'], count: 4, speed: 60, size: 2.6, life: .35, gravity: 60 });
    }
  }

  let captured = false, reachedHome = false;
  const landed = player.tokens[move.token];
  if (landed === 56) {
    reachedHome = true;
    sfx.home();
    log(`<b>${esc(player.name)}</b> got a token home!`);
    const c = fx.at($('board'), 300, 300, 600, 600);
    fx.flash(c.x, c.y, { size: 130 });
    fx.ring(c.x, c.y, { size: 110, width: 8 });
    fx.ring(c.x, c.y, { size: 80, color: col.hex, delay: .12 });
    fx.burst(c.x, c.y, { colors: [...pal, '#ffd56b'], count: 46, speed: 380, shape: 'mix', size: 5, life: 1 });
    fx.text('HOME!', c.x, c.y - 40, { size: 38, color: '#fff2b8' });
    if (isMe(S.turn)) fx.buzz(30);
  } else if (landed <= 50) {
    const idx = trackIdxOf(player.color, landed), victims = SAFE.has(idx) ? [] : enemiesAt(idx, player.color);
    if (victims.length === 1) {
      captured = true;
      const v = victims[0], vp = S.players.find(p => p.color === v.color), from = vp.tokens[v.idx], p = onScreen(player.color, landed, move.token);
      sfx.capture();
      fx.shake($('frame'), 8);
      fx.flash(p.x, p.y, { color: '#ffffff', size: 90 });
      fx.ring(p.x, p.y, { size: 90, width: 8, color: '#fff' });
      fx.burst(p.x, p.y, { colors: [COLORS[v.color].hex, COLORS[v.color].light, '#fff', '#ffd56b'], count: 40, speed: 360, shape: 'mix', size: 5, life: .9 });
      fx.text(isMe(S.turn) ? 'KNOCKED OUT!' : 'OUCH!', p.x, p.y - 44, { size: 32, color: isMe(S.turn) ? '#ffd56b' : '#ff8490' });
      fx.buzz(45);
      log(`<b>${esc(player.name)}</b> captured <b>${esc(vp.name)}</b>'s token! ⚔️`);
      vp.tokens[v.idx] = -1;
      await runHome(v.color, v.idx, from);
      if (gone()) return;
      renderTokens();
    } else if (SAFE.has(idx)) {
      const p = onScreen(player.color, landed, move.token);
      fx.ring(p.x, p.y, { size: 34, color: '#ffd56b', width: 4 });
    }
  }

  if (player.tokens.every(t => t === 56)) {
    renderBars();
    await wait(450);
    if (gone()) return;
    gameOver(player);
    S.animating = false;
    return;
  }

  S.animating = false;
  if (S.dice === 6 || captured || reachedHome) {
    if (S.dice !== 6) S.consecSix = 0;
    startTurn(true);
  } else endTurn();
}

function endTurn() {
  if (S.phase === 'over') return;
  S.consecSix = 0;
  S.turn = (S.turn + 1) % S.players.length;
  startTurn();
}

/* ---------- Turn timer: the square around the player's picture ---------- */
function startTimer() {
  stopTimer();
  const player = cur();
  if (player.isAI) return;
  S.deadline = Date.now() + TURN_MS;
  if (window.AxTurnRing) AxTurnRing.set(barOf(S.turn).querySelector('.ld-face'), S.deadline, TURN_MS);
  S.timer = setInterval(() => {
    if (Date.now() < S.deadline) return;
    stopTimer();
    // Online, only the player whose turn it is may act when time runs out.
    // Both phones choosing for them would put the two boards out of step.
    if (!isMe(S.turn)) return;
    if (S.phase === 'roll') onDiceClick();
    else if (S.phase === 'move' && S.validMoves.length) {
      log(`<b>${esc(player.name)}</b> ran out of time — auto move.`);
      executeMove(player, S.validMoves[Math.floor(Math.random() * S.validMoves.length)]);
    }
  }, 400);
}
function stopTimer() {
  if (S.timer) { clearInterval(S.timer); S.timer = null; }
  if (window.AxTurnRing) AxTurnRing.clearAll();
}

/* ---------- Computer player ---------- */
function isThreatened(color, trackIdx) {
  for (const p of S.players) {
    if (p.color === color) continue;
    for (const pos of p.tokens) if (pos >= 0 && pos <= 50) {
      const dist = (trackIdx - trackIdxOf(p.color, pos) + 52) % 52;
      if (dist >= 1 && dist <= 6) return true;
    }
  }
  return false;
}
function aiRoll() { if (S.phase === 'roll' && cur().isAI) doRoll(1 + Math.floor(Math.random() * 6)); }
function aiMove() {
  if (S.phase !== 'move' || !cur().isAI) return;
  const moves = S.validMoves;
  executeMove(cur(), S.difficulty === 'easy' ? moves[Math.floor(Math.random() * moves.length)] : bestMove(moves, S.difficulty === 'medium' ? scoreMedium : scoreHard));
}
function bestMove(moves, scorer) {
  let best = moves[0], bestScore = -Infinity;
  for (const m of moves) {
    const score = scorer(m) + Math.random() * 2;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}
const landingTrackIdx = (player, move) => move.to > 50 ? null : trackIdxOf(player.color, move.to);
function wouldCapture(player, move) {
  const idx = landingTrackIdx(player, move);
  if (idx === null || SAFE.has(idx)) return 0;
  const victims = enemiesAt(idx, player.color);
  return victims.length === 1 ? 1 + Math.max(0, S.players.find(x => x.color === victims[0].color).tokens[victims[0].idx]) / 10 : 0;
}
function leavesDanger(player, move) {
  if (move.from < 0 || move.from > 50) return false;
  const idx = trackIdxOf(player.color, move.from);
  return !SAFE.has(idx) && isThreatened(player.color, idx);
}
const ownAt = (player, move, idx) => player.tokens.filter((t, i) => i !== move.token && t >= 0 && t <= 50 && trackIdxOf(player.color, t) === idx).length;
function landsSafe(player, move) {
  const idx = landingTrackIdx(player, move);
  return idx === null || SAFE.has(idx) || ownAt(player, move, idx) > 0 || !isThreatened(player.color, idx);
}
function formsBlockade(player, move) {
  const idx = landingTrackIdx(player, move);
  return idx !== null && ownAt(player, move, idx) > 0;
}
function scoreMedium(move) {
  const p = cur();
  let s = 0;
  if (move.from === -1) s += 25;
  s += wouldCapture(p, move) * 40;
  if (move.to === 56) s += 45;
  if (move.to > 50 && move.to < 56) s += 22;
  if (landsSafe(p, move)) s += 12;
  if (formsBlockade(p, move)) s += 14;
  return s + move.to * .35;
}
function scoreHard(move) {
  const p = cur();
  let s = 0;
  if (move.from === -1) s += 30;
  s += wouldCapture(p, move) * 55;
  if (move.to === 56) s += 60;
  if (move.to > 50 && move.to < 56) s += 28;
  if (formsBlockade(p, move)) s += 24;
  if (leavesDanger(p, move)) s += 26;
  if (landsSafe(p, move)) s += 14; else s -= 34;
  if (move.from >= 0 && move.from <= 50 && ownAt(p, move, trackIdxOf(p.color, move.from)) > 0) s -= 16;
  s += move.to * .3;
  if (move.to > 40) s += (move.to - 40) * .6;
  return s;
}

/* ---------- Dice ---------- */
// Turns (x, y) that bring each value to the front.
const FACE = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const SIDES = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
const spin = [0, 0];
function buildDice() {
  const d = $('dice');
  d.innerHTML = Object.entries(SIDES).map(([v, tr]) =>
    `<div class="dice-face${v === '1' ? ' one' : ''}" data-v="${v}" style="transform:${tr} translateZ(calc(var(--d) / 2))">${Array.from({ length: 9 }, (_, i) => `<div${PIPS[v].includes(i) ? ' class="pip"' : ''}></div>`).join('')}</div>`).join('');
  d.style.transform = 'rotateX(0deg) rotateY(0deg)';
  $('stage').addEventListener('click', onDiceClick);
}
function rollDiceVisual(value, done) {
  // Always two or more full turns forward, stopping exactly on the rolled face.
  const next = (from, face) => { let a = face; while (a < from + 700) a += 360; return a; };
  spin[0] = next(spin[0], FACE[value][0]);
  spin[1] = next(spin[1], FACE[value][1]);
  $('dice').style.transform = `rotateX(${spin[0]}deg) rotateY(${spin[1]}deg)`;
  const tilt = $('stage').firstElementChild;
  if (!calm && tilt.animate) {
    const t = 'rotateX(-14deg) rotateY(16deg)';
    tilt.animate([{ transform: `translateY(0) scale(1) ${t}` }, { transform: `translateY(-34px) scale(1.45) ${t}`, offset: .4 }, { transform: `translateY(0) scale(1) ${t}`, offset: .82 }, { transform: `translateY(-6px) scale(1.03) ${t}`, offset: .9 }, { transform: `translateY(0) scale(1) ${t}` }], { duration: 640, easing: 'ease-in-out' });
  }
  setTimeout(done, 660);
}
// The dice sits in the bar of whoever's turn it is.
function moveDice() {
  const slot = barOf(S.turn).querySelector('.ld-slot'), stage = $('stage');
  if (stage.parentNode === slot) return;
  slot.appendChild(stage);
  if (!calm && stage.animate) stage.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.3,1.5,.5,1)' });
}

/* ---------- Player bars ---------- */
const barOf = seat => $(seat === viewSeat ? 'barMe' : 'barTop');
function buildBars() {
  const stage = $('stage');
  $('park').appendChild(stage); // keep the dice while the bars are rebuilt
  S.players.forEach((p, i) => {
    const bar = barOf(i), c = COLORS[p.color];
    bar.style.setProperty('--pc', c.hex); bar.style.setProperty('--pl', c.light);
    bar.innerHTML = `<div class="ld-face"><div class="p-avatar">${window.ic ? ic(p.isAI ? 'robot' : 'user') : ''}</div></div>
      <div class="ld-who"><div class="ld-name"${S.online ? ' data-raw' : ''}>${esc(p.name)}</div><div class="ld-status"></div><div class="ld-homes"><i></i><i></i><i></i><i></i></div></div>
      <div class="ld-slot"></div>`;
  });
  moveDice();
  paintFaces();
  renderBars();
}
function paintFaces() {
  if (!window.AxPlayers) return;
  S.players.forEach((p, i) => {
    const el = barOf(i).querySelector('.p-avatar');
    if (!el) return;
    if (S.online) AxPlayers.paint(el, i === S.mySeat ? 'me' : 'opp');
    else if (S.mode === 'ai' && !p.isAI) AxPlayers.paint(el, 'me');
  });
}
function renderBars() {
  S.players.forEach((p, i) => {
    const bar = barOf(i), home = p.tokens.filter(t => t === 56).length;
    bar.classList.toggle('on', i === S.turn && S.phase !== 'over' && S.phase !== 'idle');
    bar.querySelectorAll('.ld-homes i').forEach((d, k) => d.classList.toggle('in', k < home));
  });
}
function setStatus(text) {
  S.players.forEach((_, i) => { const el = barOf(i).querySelector('.ld-status'); if (el) el.textContent = i === S.turn ? text : ''; });
}
window.addEventListener('ax:players', () => { try { if (S.players.length) paintFaces(); } catch (_) {} });
function log(html) {
  const item = document.createElement('div');
  item.className = 'log-item';
  item.innerHTML = html;
  $('log').prepend(item);
  while ($('log').children.length > 30) $('log').lastChild.remove();
}

/* ---------- Match ---------- */
function newGame(config) {
  stopTimer();
  gameId++;
  remote.length = 0;
  S.mode = config.mode;
  S.players = [
    { color: 'red', name: config.redName, isAI: false, tokens: [-1, -1, -1, -1] },
    { color: 'yellow', name: config.yellowName, isAI: !!config.yellowAI, tokens: [-1, -1, -1, -1] }
  ];
  S.turn = 0;
  S.dice = null;
  S.consecSix = 0;
  S.validMoves = [];
  S.phase = 'idle';
  S.animating = false;
  viewSeat = config.mode === 'online' && S.mySeat === 1 ? 1 : 0;
  $('log').innerHTML = '';
  closeAllModals();
  buildBoard();
  buildTokens0();
  log(`<b>${esc(config.redName)}</b> vs <b>${esc(config.yellowName)}</b> — Red starts! ⚔️`);
  later(startTurn, 900);
  if (window.gameCommon && window.gameCommon.startGamePlay) window.gameCommon.startGamePlay();
}
function buildTokens0() { buildBars(); buildTokens(); }

function gameOver(winner) {
  S.phase = 'over';
  stopTimer();
  renderBars();
  setStatus('');
  const seat = S.players.indexOf(winner);
  // Online: "we" are whichever seat we were dealt, not always red.
  const iWon = S.online ? seat === S.mySeat : (S.mode === 'ai' ? !winner.isAI : winner.color === 'red');
  if (S.online && !S.applyingRemote && window.onlineMode_ludo) window.onlineMode_ludo.reportGameOver(seat);
  saveResult(winner, iWon);
  if (iWon) fx.fireworks(5);
  if (window.gameCommon && window.gameCommon.started) {
    setTimeout(() => window.gameCommon.showResult(iWon, `<b>${esc(winner.name)}</b> wins the match.`), iWon && !calm ? 700 : 200);
    return;
  }
  $('goEmoji').textContent = iWon ? '🏆' : '💀';
  $('goTitle').textContent = iWon ? 'Victory!' : 'Defeat';
  $('goSub').textContent = `${winner.name} wins the match.`;
  later(() => $('gameOverModal').classList.add('show'), 900);
  if (iWon) sfx.win(); else sfx.capture();
}

function saveResult(winner, won) {
  try {
    const user = JSON.parse(localStorage.getItem('arenax_user') || 'null');
    if (user) {
      user.gamesPlayed = (user.gamesPlayed || 0) + 1;
      if (won) user.gamesWon = (user.gamesWon || 0) + 1;
      localStorage.setItem('arenax_user', JSON.stringify(user));
    }
    const act = JSON.parse(localStorage.getItem('arenax_activity') || '[]');
    act.unshift({ icon: '🎮', text: `Ludo vs ${S.players.find(p => p.color !== winner.color).name} — ${winner.name} won`, ts: Date.now() });
    localStorage.setItem('arenax_activity', JSON.stringify(act.slice(0, 12)));
  } catch (e) {}
}

/* ---------- Menus ---------- */
function closeAllModals() { document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('show')); }
function showMenu() {
  stopTimer();
  gameId++; // stops anything the old match still had planned
  S.phase = 'idle';
  $('stage').classList.remove('ready');
  closeAllModals();
  $('menuModal').classList.add('show');
}
function backToMenu() { closeAllModals(); $('menuModal').classList.add('show'); }
const startLocal = () => newGame({ mode: 'local', redName: 'Player 1', yellowName: 'Player 2' });
function pickMode(mode) {
  closeAllModals();
  if (mode === 'ai') $('aiModal').classList.add('show');
  // Online carries its own matchmaking + wager flow in the OnlineMode
  // modal, so it must not go through startWithWager().
  else if (mode === 'online') window.onlineMode_ludo?.showModal();
  else window.gameCommon.startFree(startLocal);
}
function startAIGame() {
  window.gameCommon.startWithWager(() => {
    const names = { easy: 'Bolt (Easy)', medium: 'Vex (Medium)', hard: 'Nova (Hard)' };
    newGame({ mode: 'ai', redName: 'You', yellowName: names[S.difficulty] || 'AI', yellowAI: true });
  });
}
function rematch() {
  $('gameOverModal').classList.remove('show');
  if (S.mode === 'ai') return startAIGame();
  if (S.mode === 'local') return startLocal();
  showMenu();
}
document.querySelectorAll('.diff-btn').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.diff-btn').forEach(x => x.classList.toggle('selected', x === btn));
  S.difficulty = btn.dataset.diff;
}));

/* ---------- Online bridge ---------- */
// The opponent's rolls and moves are replayed one at a time, each only once
// this phone has caught up. (They used to be applied on arrival, so one that
// came in mid-animation was lost and the boards no longer matched.)
const remote = [];
let pumping = false;
const canApply = a => !S.animating && (a.roll ? S.phase === 'roll' : S.phase === 'move' && S.turn === a.seat);
async function applyOne(a) {
  if (a.roll) return doRoll(a.roll);
  const player = S.players[a.seat], move = getValidMoves(player, S.dice).find(m => m.token === a.token);
  if (!move) return;
  // Must await: executeMove is async and gameOver() runs after its awaits, so
  // an early flag reset would make BOTH clients report the result and settle
  // the wager twice.
  S.applyingRemote = true;
  try { await executeMove(player, move); } finally { S.applyingRemote = false; }
}
function applyRemote(a) {
  // Ready now: run it straight away, so S.phase has changed when this returns.
  if (!pumping && !remote.length && canApply(a)) return applyOne(a);
  remote.push(a);
  return pump();
}
async function pump() {
  if (pumping) return;
  pumping = true;
  try {
    while (remote.length) {
      if (S.phase === 'over') { remote.length = 0; break; }
      if (!canApply(remote[0])) { await wait(40); continue; }
      await applyOne(remote.shift());
    }
  } finally { pumping = false; }
}

window.ludoApi = {
  state: S,
  newGame, doRoll, executeMove, startTurn, endTurn, getValidMoves, cur, log, stopTimer, closeAllModals,
  applyRemoteRoll: value => applyRemote({ roll: value }),
  applyRemoteMove: (seat, token) => applyRemote({ seat, token }),
  // Used by the tests.
  yardOf: color => ({ start: tokenPos(color, 0, 0), yard: [0, 1, 2, 3].map(i => tokenPos(color, -1, i)) }),
  refresh: () => renderTokens(true)
};

buildBoard();
buildDice();
log('<b>Welcome to Ludo Stars.</b> Pick a mode to start playing.');
