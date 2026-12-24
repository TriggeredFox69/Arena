/* === Carrom Main — standalone bootstrap and shell wiring === */

import { CarromGame } from './app/game.js?v=4';
import { PHASE, TURN, GAME_MODE, DIFFICULTY, WIN_SCORE, getQueen } from './state.js';

let game;
let selectedDifficulty = DIFFICULTY.MEDIUM;

function init() {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;

  game = new CarromGame(canvas, {
    onGameOver: showResult,
    onStateChange: updateHUD,
    onFrame: paintRail,
  });
  window.carromGame = game;
  window.CARROM_GAME_MODE = GAME_MODE;
  bindRail();

  // Score target labels
  document.querySelectorAll('.player-target').forEach(el => {
    el.textContent = `/ ${WIN_SCORE}`;
  });

  // Menu wiring
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => selectDifficulty(btn.dataset.diff));
  });
  document.getElementById('btnAiEasy')?.addEventListener('click', () => selectDifficulty('easy'));
  document.getElementById('btnAiMed')?.addEventListener('click', () => selectDifficulty('medium'));
  document.getElementById('btnAiHard')?.addEventListener('click', () => selectDifficulty('hard'));

  document.getElementById('btnPlayAi')?.addEventListener('click', () => startGame(GAME_MODE.AI, selectedDifficulty));
  document.querySelectorAll('.js-start').forEach(btn => {
    btn.addEventListener('click', () => startGame(GAME_MODE.AI, selectedDifficulty));
  });
  document.getElementById('btnLocal')?.addEventListener('click', () => startGame(GAME_MODE.LOCAL, DIFFICULTY.MEDIUM));

  document.getElementById('btnRematch')?.addEventListener('click', () => {
    const mode = game.state?.mode || GAME_MODE.AI;
    const diff = game.state?.difficulty || selectedDifficulty;
    hideResult();
    startGame(mode, diff);
  });
  document.getElementById('btnMenu')?.addEventListener('click', backToMenu);
  document.getElementById('btnLobby')?.addEventListener('click', backToMenu);

  document.getElementById('btnSound')?.addEventListener('click', () => {
    const muted = game.toggleMute();
    updateSoundIcon(muted);
  });
  updateSoundIcon(game.audio.isMuted());

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    // When GameCommon is active, Escape is handled as pause/resume there
    if (typeof window.gameCommon !== 'undefined' && window.gameCommon) return;
    if (e.key === 'Escape' && game.state && game.state.phase !== PHASE.GAME_OVER) {
      backToMenu();
    }
  });

  // Allow external GameCommon integration to take over menu visibility
  if (typeof window.setupCarromGameCommon === 'function') {
    window.setupCarromGameCommon({ startGame, backToMenu, getGame: () => game });
  }

  // ---- Online bridge -----------------------------------------------------
  // main.js is an ES module, so games/carrom-online.js (a classic script)
  // cannot import from it — publish the minimum surface it needs.
  // Note this deliberately calls startNew(GAME_MODE.PVP) instead of going
  // through start()'s mapHostMode(), which folds 'pvp' into LOCAL and would
  // disable the per-player turn gate in _canInteract().
  window.carromApi = {
    GAME_MODE,
    TURN,
    getGame: () => game,
    start: startGame,
    // Begin an online match as player 1 (host) or player 2 (guest).
    startOnline(playerNumber) {
      hideResult();
      document.getElementById('menuScreen')?.classList.add('hidden');
      document.getElementById('gameScreen')?.classList.remove('hidden');
      game.setPlayerNumber(playerNumber);
      game.startNew(GAME_MODE.PVP, DIFFICULTY.MEDIUM);
      game.start();
      updateHUD(game.getState());
    },
    // Replace local state with the shooter's authoritative snapshot.
    applySnapshot(snapshot) {
      if (!snapshot) return;
      const n = game.myPlayerNumber;
      game.resumeState(snapshot);
      game.setPlayerNumber(n); // resumeState must not clobber our identity
      updateHUD(game.getState());
    },
    refreshHud() { updateHUD(game.getState()); }
  };
}

function selectDifficulty(diff) {
  selectedDifficulty = diff;
  document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById(diff === 'easy' ? 'btnAiEasy' : diff === 'medium' ? 'btnAiMed' : 'btnAiHard');
  btn?.classList.add('active');
}

function startGame(mode, difficulty) {
  hideResult();
  document.getElementById('menuScreen')?.classList.add('hidden');
  document.getElementById('gameScreen')?.classList.remove('hidden');

  game.startNew(mode, difficulty);
  game.start();
  updateHUD(game.getState());

  if (typeof window.gameCommon !== 'undefined' && window.gameCommon.startGamePlay) {
    window.gameCommon.startGamePlay();
  }
}

function backToMenu() {
  game.destroy();
  document.getElementById('menuScreen')?.classList.remove('hidden');
  document.getElementById('gameScreen')?.classList.add('hidden');
  hideResult();

  // Recreate a fresh game object for the menu
  const canvas = document.getElementById('gameCanvas');
  game = new CarromGame(canvas, {
    onGameOver: showResult,
    onStateChange: updateHUD,
    onFrame: paintRail,
  });
  window.carromGame = game;
}

function showResult(result) {
  const state = game.getState();
  const myWinner = game.myPlayerNumber === 2 ? 'p2' : 'p1';
  const won = state.mode === GAME_MODE.AI ? result.winner === 'p1' : result.winner === myWinner;
  const details = `Final score — ${state.scores.p1} vs ${state.scores.p2} (target ${WIN_SCORE})`;

  if (typeof window.gameCommon !== 'undefined' && window.gameCommon.showResult) {
    window.gameCommon.showResult(won, details);
    return;
  }

  const modal = document.getElementById('resultModal');
  const title = document.getElementById('resultTitle');
  const msg = document.getElementById('resultMsg');

  let titleText;
  let titleClass = 'winner-text';

  if (state.mode === GAME_MODE.AI) {
    if (result.winner === 'p1') {
      titleText = '🏆 You Win!';
    } else {
      titleText = '😔 AI Wins';
      titleClass = 'loser-text';
    }
  } else {
    titleText = result.winner === 'p1' ? '🏆 Player 1 Wins!' : '🏆 Player 2 Wins!';
  }

  if (title) {
    title.textContent = titleText;
    title.className = titleClass;
  }
  if (msg) {
    msg.textContent = details;
  }
  modal?.classList.add('show');
}

function hideResult() {
  document.getElementById('resultModal')?.classList.remove('show');
}

function updateSoundIcon(muted) {
  const btn = document.getElementById('btnSound');
  if (btn) btn.innerHTML = window.ic ? window.ic(muted ? 'speaker-slash' : 'speaker-high') : '';
}

// ---- The rail under the board: drag it to move the striker; while aiming it shows the power ----
let railDrag = null, railShown = '';
function bindRail() {
  const rail = document.getElementById('crRail'), track = rail && rail.querySelector('.cr-track');
  if (!rail) return;
  const at = e => { const r = track.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
  rail.addEventListener('pointerdown', e => {
    if (railDrag || !game.canAct()) return;
    const t = at(e), now = game.railPos, w = track.getBoundingClientRect().width;
    // Grab the knob where it is touched; anywhere else brings it under the finger.
    railDrag = { id: e.pointerId, off: Math.abs(t - now) * w < 34 ? now - t : 0 };
    try { rail.setPointerCapture(e.pointerId); } catch (_) {}
    rail.classList.add('held');
    game.moveToRail(t + railDrag.off);
  });
  rail.addEventListener('pointermove', e => { if (railDrag && railDrag.id === e.pointerId) game.moveToRail(at(e) + railDrag.off); });
  const end = e => { if (!railDrag || railDrag.id !== e.pointerId) return; railDrag = null; rail.classList.remove('held'); if (game.state) game.moveToRail(game.railPos, true); };
  rail.addEventListener('pointerup', end);
  rail.addEventListener('pointercancel', end);
}

function paintRail(g) {
  const rail = document.getElementById('crRail');
  if (!rail || !g.state) return;
  const power = Math.round(g.aimPower * 100), act = g.canAct(), aiming = g.state.phase === PHASE.AIMING;
  const key = [g.railPos.toFixed(4), power, act, aiming, g.state.turn, g.state.phase].join();
  if (key === railShown) return;
  railShown = key;
  rail.style.setProperty('--x', Math.max(0, Math.min(1, g.railPos)));
  rail.style.setProperty('--p', power / 100);
  rail.classList.toggle('off', !act);
  rail.classList.toggle('aim', aiming);
  const cap = rail.querySelector('.cr-cap'), names = window.__carromNames;
  const text = aiming ? (power ? `Power ${power}%` : 'Let go here to cancel')
    : act ? 'Slide to move, pull back on the board to shoot'
    : g.state.phase === PHASE.SHOT_ACTIVE ? 'Coins are moving' : g.state.mode === GAME_MODE.AI ? 'Arena AI is aiming' : names ? `${g.state.turn === TURN.P1 ? names.p1 : names.p2} is aiming` : 'Please wait';
  if (cap.textContent !== text) cap.textContent = text;
}

const setText = (el, t) => { if (el && el.textContent !== String(t)) el.textContent = t; };
let shownMsg = '', msgTimer = 0;

// Score bars, trays, coins left and the message after each shot.
function paintTable(state) {
  const potted = state.potted || { p1: [], p2: [] };
  for (const k of ['p1', 'p2']) {
    const el = document.getElementById(k + 'Info');
    if (!el) continue;
    el.style.setProperty('--s', Math.min(1, state.scores[k] / WIN_SCORE));
    const tray = el.querySelector('.cp-tray'), key = potted[k].map(c => c.id).join();
    if (tray && tray.dataset.k !== key) {
      const had = (tray.dataset.k || '').split(',');
      tray.dataset.k = key;
      tray.innerHTML = potted[k].map(c => `<i class="cc ${c.color}${had.includes(String(c.id)) ? '' : ' new'}"></i>`).join('');
    }
    const badge = el.querySelector('.cp-turn'), on = state.turn === k;
    const mine = game.myPlayerNumber === 2 && state.mode === GAME_MODE.PVP ? 'p2' : 'p1';
    setText(badge, on ? (state.mode === GAME_MODE.LOCAL || k === mine ? 'Your turn' : 'Playing') : '');
  }
  const left = c => state.coins.filter(x => x.active && x.color === c).length;
  setText(document.getElementById('leftWhite'), left('white'));
  setText(document.getElementById('leftBlack'), left('black'));
  document.getElementById('gameScreen')?.classList.toggle('i-am-p2', game.flip);
  document.getElementById('gameScreen')?.classList.toggle('my-turn', game.canAct());

  const inst = document.getElementById('instruction'), key = state.shotCount + state.lastShotMessage;
  if (inst && state.lastShotMessage && state.phase !== PHASE.SHOT_ACTIVE && key !== shownMsg) {
    shownMsg = key;
    inst.textContent = state.lastShotMessage;
    inst.className = 'cr-msg show ' + (state.lastShotResult === 'foul' ? 'bad' : state.lastShotResult === 'continue' ? 'good' : '');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => inst.classList.remove('show'), 2400);
  } else if (inst && !state.lastShotMessage) inst.classList.remove('show');
}

function updateHUD(state) {
  if (!state) return;

  const p1El = document.getElementById('p1Info');
  const p2El = document.getElementById('p2Info');
  paintTable(state);

  if (state.mode === GAME_MODE.AI) {
    p1El?.querySelector('.player-name')?.setAttribute('data-name', 'You');
    p2El?.querySelector('.player-name')?.setAttribute('data-name', 'AI');
    setText(p1El?.querySelector('.player-name'), window.AxPlayers ? AxPlayers.me().name : 'You');
    setText(p2El?.querySelector('.player-name'), 'Arena AI');
    if (window.AxPlayers) AxPlayers.paint(p1El?.querySelector('.player-dot'), 'me');
  } else {
    // Online matches publish the real names (games/carrom-online.js).
    const names = window.__carromNames;
    if (p1El?.querySelector('.player-name')) p1El.querySelector('.player-name').textContent = names ? names.p1 : 'Player 1';
    if (p2El?.querySelector('.player-name')) p2El.querySelector('.player-name').textContent = names ? names.p2 : 'Player 2';
  }

  if (p1El?.querySelector('.player-score')) p1El.querySelector('.player-score').textContent = state.scores.p1;
  if (p2El?.querySelector('.player-score')) p2El.querySelector('.player-score').textContent = state.scores.p2;

  // Update last pot widget.
  const lastPotEl = document.getElementById('lastPot');
  if (lastPotEl) {
    if (!state.lastPots || state.lastPots.length === 0) {
      lastPotEl.innerHTML = 'Last pot: <span class="pot-dot" style="background:transparent;border-color:rgba(255,255,255,0.15);"></span>';
    } else {
      const dots = state.lastPots.map(c => `<span class="pot-dot ${c}"></span>`).join('');
      lastPotEl.innerHTML = `Last pot: ${dots}`;
    }
  }

  // Without a picture: the first letter of the name (or a robot).
  for (const el of [p1El, p2El]) {
    const d = el?.querySelector('.player-dot'), name = el?.querySelector('.player-name')?.textContent || '?';
    if (!d || d.querySelector('.gx-face-img')) continue;
    const bot = el === p2El && state.mode === GAME_MODE.AI, key = bot ? 'bot' : name;
    if (d.dataset.k === key && d.childNodes.length) continue;
    d.dataset.k = key; delete d.dataset.gxFallback;
    d.innerHTML = bot && window.ic ? ic('robot') : '';
    if (!d.innerHTML) d.textContent = name.replace(/^Player /, '').charAt(0).toUpperCase();
  }

  p1El?.classList.toggle('active-player', state.turn === TURN.P1);
  p2El?.classList.toggle('active-player', state.turn === TURN.P2);

  const turnEl = document.getElementById('turnIndicator');
  if (turnEl) {
    if (state.mode === GAME_MODE.AI) {
      turnEl.textContent = state.turn === TURN.P1 ? 'Your Turn' : 'AI Turn';
    } else if (window.__carromNames) {
      const n = window.__carromNames, mine = (state.turn === TURN.P1 ? 1 : 2) === n.me;
      turnEl.textContent = mine ? 'Your Turn' : (state.turn === TURN.P1 ? n.p1 : n.p2) + "'s Turn";
    } else {
      turnEl.textContent = state.turn === TURN.P1 ? 'Player 1 Turn' : 'Player 2 Turn';
    }
  }

  const qEl = document.getElementById('queenStatus');
  if (qEl) {
    const queen = getQueen(state.coins);
    const [text, cls] = state.queenCovered ? ['Taken', 'queen-covered'] : state.queenPocketedBy ? ['Cover it now!', 'queen-pending'] : [queen && queen.active ? 'On board' : 'Pocketed', 'queen-active'];
    setText(qEl, text);
    qEl.className = 'queen-status ' + cls;
  }
}

// Host integration: make the game class available for ArenaX embedding
window.CarromClash = CarromGame;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
