/* === Carrom Game — standalone + hostable controller === */

import {
  PHASE, TURN, GAME_MODE, DIFFICULTY, BOARD_SIZE, MARGIN, STRIKER_R,
  createInitialState, cloneState, getOpponent, getPlayerSide,
  baselineFor,
} from '../state.js';
import { Simulation } from '../core/simulation.js';
import { dragToShot, shotPower } from '../core/shot.js?v=2';
import { isValidStrikerPlacement, findClearStrikerX } from '../core/collision.js';
import { resolveTurn, applyTurnPatch } from '../rules/rules-engine.js?v=2';
import { chooseShot } from '../ai/ai-controller.js';
import { Renderer } from '../render/renderer.js?v=2';
import { AudioManager } from '../audio/audio-manager.js';

function mapHostMode(mode) {
  if (mode === GAME_MODE.AI || mode === 'ai') return GAME_MODE.AI;
  if (mode === GAME_MODE.LOCAL || mode === 'local' || mode === 'pvp') return GAME_MODE.LOCAL;
  return GAME_MODE.AI;
}

export class CarromGame {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = options;
    this.renderer = new Renderer(canvas);
    this.audio = new AudioManager();
    this.audio.init();

    this.state = null;
    this.sim = null;
    this.eventIndex = 0;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.aiTimer = 0;
    this.aiTimeouts = [];
    this.lastStateChange = 0;
    this.myPlayerNumber = 1;

    this._onResize = this.resize.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);

    window.addEventListener('resize', this._onResize);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerup', this._onPointerUp);
    this._onPointerCancel = () => this._endGesture(true);
    canvas.addEventListener('pointercancel', this._onPointerCancel);
    this._onKey = this._handleKey.bind(this);
    window.addEventListener('keydown', this._onKey);

    canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

    this.resize();

    if (options.savedState) {
      this.resumeState(options.savedState);
    }
  }

  // ---- Host-facing lifecycle ----

  get turn() {
    return this.state?.turn === TURN.P2 ? 2 : 1;
  }

  get mode() {
    return this.options.mode || this.state?.mode;
  }

  start() {
    if (!this.state) {
      const mode = mapHostMode(this.options.mode);
      const difficulty = this.options.difficulty || DIFFICULTY.MEDIUM;
      this.startNew(mode, difficulty);
    }
    // Re-measure now that the game screen is visible; fixes 0-size canvas on launch.
    this.resize();
    if (!this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(t => this.loop(t));
    }
  }

  startNew(mode, difficulty) {
    const humanSide = this.options.humanColor === 'b' ? 'black' : 'white';
    this.state = createInitialState(mode, difficulty, { humanSide });
    this.state.options = {
      mode,
      difficulty,
      wager: this.options.wager || 0,
    };
    this._resetStrikerForTurn();
    this.state.phase = PHASE.PLACE_STRIKER;
    this.state.inputEnabled = true;
    this.state.aiThinking = false;
  }

  resumeState(savedState) {
    let raw = typeof savedState === 'string' ? JSON.parse(savedState) : savedState;
    this.state = cloneState(raw);
    this.state.options = {
      mode: this.state.mode,
      difficulty: this.state.difficulty,
      wager: this.options.wager || this.state.options?.wager || 0,
    };
    this.state.phase = PHASE.PLACE_STRIKER;
    this.state.inputEnabled = (this.state.mode === GAME_MODE.LOCAL) || (this.state.mode === GAME_MODE.PVP) || (this.state.turn === TURN.P1);
    this.state.aiThinking = false;
    this.state.aiPreview = null;
    this.state.dragStart = null;
    this.state.dragCurrent = null;
    this.state.accumulator = 0;
    this.state.settlingTimer = 0;
    this.state.shakeAmount = 0;
    this.state.eventLog = [];
    this._resetStrikerForTurn();
  }

  serialize() {
    if (!this.state) return null;
    const clean = cloneState(this.state);
    clean.options = {
      mode: clean.mode,
      difficulty: clean.difficulty,
      wager: this.options.wager || clean.options?.wager || 0,
    };
    return clean;
  }

  setPlayerNumber(n) {
    this.myPlayerNumber = n === 2 ? 2 : 1;
  }

  placeStriker(x, y) {
    if (!this.state || this.state.phase !== PHASE.PLACE_STRIKER) return;
    const baselineY = baselineFor(this.state.turn);
    const minX = MARGIN + STRIKER_R + 3;
    const maxX = BOARD_SIZE - MARGIN - STRIKER_R - 3;
    let sx = Math.max(minX, Math.min(maxX, x));
    sx = findClearStrikerX(baselineY, this.state.coins, sx);
    this.state.striker.x = sx;
    this.state.striker.y = baselineY;
    this.state.striker.vx = 0;
    this.state.striker.vy = 0;
  }

  shoot(vx, vy, powerRatio) {
    this._shoot(vx, vy, powerRatio);
  }

  destroy() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.aiTimeouts.forEach(id => clearTimeout(id));
    this.aiTimeouts = [];

    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointercancel', this._onPointerCancel);
    window.removeEventListener('keydown', this._onKey);

    this.state = null;
    this.sim = null;
  }

  // ---- Loop ----

  loop(timestamp) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(t => this.loop(t));

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    if (!this.state) {
      this.renderer.draw({});
      return;
    }

    if (this.state.phase === PHASE.GAME_OVER) {
      this.renderer.draw(this.state);
      return;
    }

    // AI turn handling
    if (this.state.phase === PHASE.PLACE_STRIKER &&
        this.state.mode === GAME_MODE.AI &&
        this.state.turn === TURN.P2 &&
        !this.state.aiThinking) {
      this.aiTimer += dt;
      if (this.aiTimer > 0.55) {
        this.aiTimer = 0;
        this._runAI();
      }
    }

    // Physics
    if (this.state.phase === PHASE.SHOT_ACTIVE) {
      if (!this.sim) this.sim = new Simulation(this.state);
      const { remainingAcc, totalImpact } = this.sim.substep(this.state.accumulator + dt);
      this.state.accumulator = remainingAcc;

      if (totalImpact > 2.0) {
        this.state.shakeAmount = Math.min(this.state.shakeAmount + totalImpact * 0.5, 8);
      }

      this._processEvents();

      if (this.sim.isSettled()) {
        this.state.settlingTimer += dt;
        if (this.state.settlingTimer >= 0.28) {
          this._finishShot();
        }
      } else {
        this.state.settlingTimer = 0;
      }
    }

    // VFX / particles
    this.renderer.updateParticles(dt);

    // Shake decay
    this.state.shakeAmount *= 0.88;
    if (this.state.shakeAmount < 0.1) this.state.shakeAmount = 0;

    this.renderer.flip = this.flip;
    this.renderer.draw(this._shownState(dt));
    if (typeof this.options.onLive === 'function') { const l = this.liveView(); if (l) this.options.onLive(l); }
    if (typeof this.options.onFrame === 'function') this.options.onFrame(this);
    this._emitStateChangeThrottled();
  }

  // ---- Input ----
  // Two separate jobs, so a finger never does the wrong one:
  //  - the rail under the board, the red line and a sideways drag on the striker MOVE it
  //  - pulling back from the striker, or from anywhere else on the board, AIMS it
  // The pointer is captured, so a pull may leave the board (the striker sits near the edge).

  // The guest in an online match sees the board turned, so their striker is at the bottom.
  get flip() { return !!this.state && this.state.mode === GAME_MODE.PVP && this.myPlayerNumber === 2; }
  _view(v) { return this.flip ? BOARD_SIZE - v : v; }

  canAct() {
    return this._canInteract() && !(this.state.mode === GAME_MODE.AI && this.state.turn === TURN.P2)
      && (this.state.phase === PHASE.PLACE_STRIKER || this.state.phase === PHASE.AIMING);
  }

  get strikerRange() { return { min: MARGIN + STRIKER_R + 3, max: BOARD_SIZE - MARGIN - STRIKER_R - 3 }; }

  // 0..1 along the rail, as the player sees it.
  get railPos() { const r = this.strikerRange; return (this._view(this.state.striker.x) - r.min) / (r.max - r.min); }
  moveToRail(t, done) {
    if (!this.canAct() || this.state.phase !== PHASE.PLACE_STRIKER) return;
    const r = this.strikerRange;
    this._placeStriker({ x: this._view(r.min + Math.max(0, Math.min(1, t)) * (r.max - r.min)) }, done);
  }

  get aimPower() {
    const s = this.state;
    if (s && s.phase === PHASE.AIMING && s.dragStart) return shotPower(s.striker, s.dragStart, s.dragCurrent);
    const o = this._watching() ? this.opp : null;
    return o && o.pull ? shotPower(s.striker, { x: 0, y: 0 }, o.pull) : 0;
  }

  // ---- Online: what this player is doing, and the opponent's side of it ----

  liveView() {
    const s = this.state;
    if (!s || s.mode !== GAME_MODE.PVP || !this.canAct()) return null;
    const l = { x: Math.round(s.striker.x * 10) / 10 };
    if (s.phase === PHASE.AIMING && s.dragStart) l.d = [Math.round(s.dragCurrent.x - s.dragStart.x), Math.round(s.dragCurrent.y - s.dragStart.y)];
    return l;
  }

  setOpponentLive(l) {
    if (!l || !Number.isFinite(l.x)) { this.opp = null; return; }
    const r = this.strikerRange, lim = v => Math.max(-BOARD_SIZE, Math.min(BOARD_SIZE, v));
    const to = Array.isArray(l.d) && Number.isFinite(l.d[0]) && Number.isFinite(l.d[1]) ? { x: lim(l.d[0]), y: lim(l.d[1]) } : null;
    const pull = to && ((this.opp && this.opp.pull) || { ...to });
    this.opp = { x: Math.max(r.min, Math.min(r.max, l.x)), to, pull };
  }

  _watching() {
    const s = this.state;
    return !!s && !!this.opp && s.mode === GAME_MODE.PVP && s.phase === PHASE.PLACE_STRIKER && !this._isMyShot();
  }

  // The table as it is drawn: with the opponent's striker and pull on it.
  _shownState(dt) {
    if (!this._watching()) return this.state;
    const o = this.opp, s = this.state, k = 1 - Math.exp(-dt / .04);
    s.striker.x += (o.x - s.striker.x) * k;
    if (!o.pull) return s;
    o.pull.x += (o.to.x - o.pull.x) * k; o.pull.y += (o.to.y - o.pull.y) * k;
    return { ...s, phase: PHASE.AIMING, dragStart: { x: 0, y: 0 }, dragCurrent: { ...o.pull } };
  }

  _handleKey(e) {
    if (!/^Arrow(Left|Right)$/.test(e.key) || !this.canAct() || this.state.phase !== PHASE.PLACE_STRIKER) return;
    e.preventDefault();
    this._placeStriker({ x: this.state.striker.x + (e.key === 'ArrowLeft' ? -1 : 1) * (this.flip ? -1 : 1) * (e.shiftKey ? 2 : 9) }, true);
  }

  resize() {
    this.renderer.resize();
    if (this.state) this.renderer.draw(this.state);
  }

  _canInteract() {
    if (!this.state || this.state.phase === PHASE.GAME_OVER || !this.state.inputEnabled || this.state.aiThinking) return false;
    if (this.state.mode === GAME_MODE.LOCAL || this.state.mode === GAME_MODE.AI) return true;
    const myTurn = this.myPlayerNumber === 2 ? TURN.P2 : TURN.P1;
    return this.state.turn === myTurn;
  }

  _canvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = BOARD_SIZE / rect.width;
    return {
      x: this._view((e.clientX - rect.left) * scale),
      y: this._view((e.clientY - rect.top) * scale),
    };
  }

  _handlePointerDown(e) {
    if (this._gesture || !this.canAct() || (e.button || 0) > 0) return;
    const pos = this._canvasPos(e), s = this.state.striker;
    const near = Math.hypot(pos.x - s.x, pos.y - s.y) < s.r * 2.6;
    const onLine = Math.abs(pos.y - s.y) < 30;
    try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
    this._gesture = { id: e.pointerId, start: pos, grab: s.x - pos.x, mode: near ? 'either' : onLine ? 'move' : 'aim' };
    if (this._gesture.mode === 'move') { this._gesture.grab = 0; this._placeStriker(pos); }
  }

  _handlePointerMove(e) {
    const g = this._gesture;
    if (!g || g.id !== e.pointerId) return;
    if (!this.canAct()) { this._endGesture(true); return; }
    const pos = this._canvasPos(e), dx = pos.x - g.start.x, dy = pos.y - g.start.y;
    if (g.mode === 'either' && Math.hypot(dx, dy) > 13) g.mode = Math.abs(dx) > Math.abs(dy) * 2 ? 'move' : 'aim';
    if (g.mode === 'move') { this._placeStriker({ x: pos.x + g.grab }); return; }
    if (g.mode !== 'aim') return;
    if (this.state.phase !== PHASE.AIMING) { this.state.phase = PHASE.AIMING; this.audio.playAim(); }
    this.state.dragStart = g.start;
    this.state.dragCurrent = pos;
  }

  _handlePointerUp(e) {
    if (this._gesture && this._gesture.id === e.pointerId) this._endGesture(false);
  }

  _endGesture(cancelled) {
    const g = this._gesture;
    this._gesture = null;
    if (!g || !this.state) return;
    if (g.mode === 'move') { this._placeStriker({ x: this.state.striker.x }, true); return; }
    if (this.state.phase !== PHASE.AIMING) return;
    const shot = cancelled ? null : dragToShot(this.state.striker, this.state.dragStart, this.state.dragCurrent);
    this.state.dragStart = null;
    this.state.dragCurrent = null;
    this.state.phase = PHASE.PLACE_STRIKER;
    if (shot) this._shoot(shot.vx, shot.vy, shot.power);
  }

  _placeStriker(pos, done) {
    const baselineY = baselineFor(this.state.turn), r = this.strikerRange;
    const x = findClearStrikerX(baselineY, this.state.coins, Math.max(r.min, Math.min(r.max, pos.x)));
    this.state.striker.x = x;
    this.state.striker.y = baselineY;
    this.state.striker.vx = 0;
    this.state.striker.vy = 0;

    // The other phone only needs to see it glide: ten times a second is plenty.
    const now = performance.now();
    if (typeof this.options.onStrikerPlace === 'function' && (done || now - (this._placeSent || 0) > 100)) {
      this._placeSent = now;
      this.options.onStrikerPlace({ x, y: baselineY });
    }
  }

  _shoot(vx, vy, powerRatio) {
    this.state.striker.vx = vx;
    this.state.striker.vy = vy;
    this.state.striker.active = true;
    this.state.phase = PHASE.SHOT_ACTIVE;
    this.state.inputEnabled = false;
    this.state.shotResolved = false;
    this.state.settlingTimer = 0;
    this.state.accumulator = 0;
    this.state.shakeAmount = 0;
    this.state.shotCount++;
    this.state.eventLog = [];
    this.sim = new Simulation(this.state);
    this.eventIndex = 0;
    this._fxRun = 0;
    this.audio.playStrikerHit(powerRatio || 0.5);

    if (typeof this.options.onShoot === 'function') {
      this.options.onShoot({
        strikerX: this.state.striker.x,
        strikerY: this.state.striker.y,
        vx, vy,
        power: powerRatio || Math.hypot(vx, vy) / 700
      });
    }
  }

  // ---- AI ----

  _runAI() {
    if (!this.state || this.state.phase !== PHASE.PLACE_STRIKER) return;
    this.state.aiThinking = true;
    this.state.inputEnabled = false;

    const thinkId = setTimeout(() => {
      if (!this.state || this.state.phase !== PHASE.PLACE_STRIKER) return;
      const shot = chooseShot(this.state);
      this.state.aiPreview = { sx: shot.sx, sy: shot.sy, vx: shot.vx, vy: shot.vy };
      this.state.striker.x = shot.sx;
      this.state.striker.y = shot.sy;

      const shootId = setTimeout(() => {
        if (!this.state || this.state.phase !== PHASE.PLACE_STRIKER) return;
        this.state.aiPreview = null;
        this._shoot(shot.vx, shot.vy, Math.hypot(shot.vx, shot.vy) / 340);
        this.state.aiThinking = false;
      }, 620);
      this.aiTimeouts.push(shootId);
    }, 60);
    this.aiTimeouts.push(thinkId);
  }

  // ---- Effects (js/game-fx.js) ----

  _isMyShot() {
    const s = this.state;
    if (s.mode === GAME_MODE.LOCAL) return true;
    return s.turn === (s.mode === GAME_MODE.PVP && this.myPlayerNumber === 2 ? TURN.P2 : TURN.P1);
  }

  _hitFx(x, y, power) {
    const fx = window.AxFx;
    if (!fx) return;
    const p = fx.at(this.canvas, this._view(x), this._view(y), BOARD_SIZE, BOARD_SIZE);
    fx.burst(p.x, p.y, { shape: 'spark', colors: ['#ffffff', '#ffe0a0'], count: Math.min(16, 4 + power), speed: 110 + power * 14, size: 2.4, life: .35, gravity: 0 });
    if (power > 7 && performance.now() - (this._ringAt || 0) > 250) (this._ringAt = performance.now()), fx.ring(p.x, p.y, { size: 24 + power * 2, color: '#ffffff', width: 4, life: .35 });
  }

  _pocketFx(ev) {
    const fx = window.AxFx;
    if (!fx) return;
    const p = fx.at(this.canvas, this._view(ev.x), this._view(ev.y), BOARD_SIZE, BOARD_SIZE);
    const queen = ev.color === 'red', striker = ev.bodyType === 'striker';
    const c = striker ? '#ff5e6e' : queen ? '#ff4d7a' : ev.color === 'white' ? '#fff6dc' : '#8a6cff';
    fx.flash(p.x, p.y, { color: striker ? '#ff8a96' : '#fff2b8', size: queen ? 120 : 72 });
    fx.ring(p.x, p.y, { color: c, size: queen ? 100 : 58, width: 6 });
    fx.burst(p.x, p.y, { colors: [c, '#ffffff', '#ffd56b'], count: queen ? 50 : 28, speed: queen ? 400 : 290, shape: 'mix', life: .9 });
    fx.buzz(striker ? 60 : 22);
    if (striker) { fx.text('FOUL!', p.x, p.y, { color: '#ff6b7b', size: 30 }); return; }
    if (queen) { fx.text('QUEEN!', p.x, p.y, { color: '#ff86a6', size: 38 }); return; }
    if (!this._isMyShot() || ev.side !== getPlayerSide(this.state, this.state.turn)) return;
    this._fxRun = (this._fxRun || 0) + 1;
    fx.text(['NICE!', 'DOUBLE!', 'TRIPLE!', 'UNREAL!'][Math.min(4, this._fxRun) - 1], p.x, p.y, { size: 26 + Math.min(3, this._fxRun) * 5 });
  }

  // ---- Rules / resolution ----

  _processEvents() {
    if (!this.sim) return;
    const events = this.sim.events;
    let maxCoinImpulse = 0;
    let maxWallImpulse = 0;
    let strikerHitImpulse = 0;
    let maxFx = 0, fxHit = null;

    for (let i = this.eventIndex; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'collision') {
        if (ev.impulse > maxCoinImpulse) maxCoinImpulse = ev.impulse;
        if (ev.impulse > 1.2) {
          const a = this._findBody(ev.aId);
          const b = this._findBody(ev.bId);
          if (a && b) {
            this.renderer.spawnSparkle((a.x + b.x) / 2, (a.y + b.y) / 2, 'rgba(255,255,200,0.8)');
            if (ev.impulse > 3 && ev.impulse > maxFx) { maxFx = ev.impulse; fxHit = [(a.x + b.x) / 2, (a.y + b.y) / 2]; }
          }
        }
        if (ev.aId === 'striker' || ev.bId === 'striker') {
          if (ev.impulse > strikerHitImpulse) strikerHitImpulse = ev.impulse;
        }
      } else if (ev.type === 'cushion') {
        if (ev.impact > maxWallImpulse) maxWallImpulse = ev.impact;
      } else if (ev.type === 'pocket') {
        this._onPocketEvent(ev);
      }
    }
    this.eventIndex = events.length;
    if (fxHit) this._hitFx(fxHit[0], fxHit[1], Math.min(maxFx, 14));

    if (strikerHitImpulse > 0) this.audio.playStrikerHit(Math.min(strikerHitImpulse / 8, 1));
    else if (maxCoinImpulse > 0.5) this.audio.playCoinHit(Math.min(maxCoinImpulse / 6, 1));
    if (maxWallImpulse > 1.5) this.audio.playWallHit();
  }

  _findBody(id) {
    if (id === 'striker') return this.state.striker;
    return this.state.coins.find(c => c.id === id);
  }

  _onPocketEvent(ev) {
    const pocket = { x: ev.x, y: ev.y };
    this._pocketFx(ev);
    if (ev.bodyType === 'coin') {
      if (ev.color === 'red') {
        this.audio.playQueen();
        this.renderer.spawnSparkle(pocket.x, pocket.y, '#ffcf4d');
      } else {
        this.audio.playPocket();
      }
      const color = ev.color === 'white' ? '#f5f0e2' : ev.color === 'black' ? '#2a2a2a' : '#ff5e6e';
      this.renderer.spawnParticles(pocket.x, pocket.y, color, 14);
    } else if (ev.bodyType === 'striker') {
      this.audio.playFoul();
      this.renderer.spawnParticles(pocket.x, pocket.y, '#e8bc4f', 22, 3.5);
    }
  }

  _finishShot() {
    if (!this.sim) return;
    const pocketEvents = this.sim.events.filter(e => e.type === 'pocket');
    const patch = resolveTurn(this.state, pocketEvents);
    applyTurnPatch(this.state, patch);

    this.sim = null;
    this.eventIndex = 0;

    if (patch.result === 'foul') {
      this.audio.playFoul();
    }

    if (patch.gameOverWinner) {
      this._onGameOver(patch.gameOverWinner);
      return;
    }

    this._resetStrikerForTurn();
    this.state.phase = PHASE.PLACE_STRIKER;
    this.state.inputEnabled = (this.state.mode === GAME_MODE.LOCAL) || (this.state.mode === GAME_MODE.PVP) || (this.state.turn === TURN.P1);
    this.state.aiThinking = false;
    this.state.dragStart = null;
    this.state.dragCurrent = null;
    this._emitStateChangeThrottled();

    // Online: the shooter is authoritative for its own shot's outcome (the
    // same rule 8-ball pool uses). Once physics has settled and the turn patch
    // is applied, hand the result to the online layer so it can push an
    // authoritative snapshot to the peer — float physics can drift between
    // machines, so the peer replaces its own simulated result with this
    // instead of trusting its re-simulation.
    if (typeof this.options.onShotResolved === 'function') {
      this.options.onShotResolved({ turn: this.state.turn, result: patch.result });
    }
  }

  _resetStrikerForTurn() {
    const baselineY = baselineFor(this.state.turn);
    const x = findClearStrikerX(baselineY, this.state.coins, BOARD_SIZE / 2);
    this.state.striker.x = x;
    this.state.striker.y = baselineY;
    this.state.striker.vx = 0;
    this.state.striker.vy = 0;
    this.state.striker.active = true;
    this.state.striker.side = this.state.turn;
  }

  _onGameOver(winner) {
    this.state.phase = PHASE.GAME_OVER;
    this.state.inputEnabled = false;
    this.state.winner = winner;

    const userWon = winner === TURN.P1;
    const payload = {
      userWon,
      pot: (this.options.wager || 0) * 2,
      game: 'Carrom Clash',
      winner: winner === TURN.P1 ? 'p1' : 'p2',
      scores: { ...this.state.scores },
    };

    if (userWon) this.audio.playWin();
    else this.audio.playLoss();

    if (typeof this.options.onGameOver === 'function') {
      this.options.onGameOver(payload);
    }
    this._emitStateChangeThrottled();
  }

  _emitStateChangeThrottled() {
    if (typeof this.options.onStateChange !== 'function') return;
    const now = performance.now();
    if (now - this.lastStateChange < 140) return;
    this.lastStateChange = now;
    try { this.options.onStateChange(this.state); } catch (e) { /* ignore */ }
  }

  // ---- Helpers for shell ----

  getState() {
    return this.state;
  }

  setMute(value) {
    return this.audio.setMute(value);
  }

  toggleMute() {
    return this.audio.toggleMute();
  }
}
