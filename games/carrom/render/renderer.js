/* === Carrom Renderer — premium Canvas2D board, pieces, and VFX === */

import {
  BOARD_SIZE, MARGIN, PLAY_AREA, COIN_R, STRIKER_R, POCKET_R, POCKETS,
  BASELINE_OFFSET, TURN, getPlayerSide,
} from '../state.js';
import { tracePath, pullPower, MIN_PULL } from '../core/shot.js?v=2';

// The same position seen from the other side of the table.
function turned(s) {
  const t = b => ({ ...b, x: BOARD_SIZE - b.x, y: BOARD_SIZE - b.y });
  return { ...s, coins: s.coins.map(c => (c.active ? t(c) : c)), striker: t(s.striker), dragStart: s.dragStart && t(s.dragStart), dragCurrent: s.dragCurrent && t(s.dragCurrent) };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.boardTexture = null;
    this.particles = [];
    this.cssSize = 0;
  }

  resize() {
    const wrap = this.canvas.parentElement;
    if (!wrap) return;
    const maxDim = Math.min(wrap.clientWidth, wrap.clientHeight, 900);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssSize = maxDim;
    this.canvas.style.width = `${maxDim}px`;
    this.canvas.style.height = `${maxDim}px`;
    this.canvas.width = Math.floor(maxDim * dpr);
    this.canvas.height = Math.floor(maxDim * dpr);
    this.dpr = dpr;
    this.boardTexture = null; // regenerate at new size if needed
  }

  _createBoardTexture() {
    const size = BOARD_SIZE;
    // Draw the board at screen resolution so it stays sharp on high-DPI phones.
    const k = Math.min(Math.max(((this.cssSize || size) / size) * (this.dpr || 1), 1), 2.5);
    const c = document.createElement('canvas');
    c.width = Math.round(size * k);
    c.height = Math.round(size * k);
    const ctx = c.getContext('2d');
    ctx.scale(k, k);

    // Outer frame
    const frame = ctx.createLinearGradient(0, 0, size, size);
    frame.addColorStop(0, '#6b3417'); frame.addColorStop(.28, '#3a1809'); frame.addColorStop(.5, '#5a2a12'); frame.addColorStop(.74, '#2c1106'); frame.addColorStop(1, '#5b2b13');
    ctx.fillStyle = frame;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.globalAlpha = .16; ctx.lineWidth = 1.2;
    for (let i = 0; i < 90; i++) {
      const at = Math.random() * MARGIN, side = i % 4, from = Math.random() * size * .6, to = from + size * (.2 + Math.random() * .3);
      ctx.strokeStyle = i % 2 ? '#1b0a03' : '#c98a4e';
      ctx.beginPath();
      if (side < 2) { const y = side ? size - at : at; ctx.moveTo(from, y); ctx.lineTo(to, y + 1); } else { const x = side === 2 ? at : size - at; ctx.moveTo(x, from); ctx.lineTo(x + 1, to); }
      ctx.stroke();
    }
    ctx.restore();
    // Gold inlay
    const inlay = ctx.createLinearGradient(0, 0, size, size);
    inlay.addColorStop(0, '#ffe9a8'); inlay.addColorStop(.35, '#b88a2d'); inlay.addColorStop(.6, '#ffe39a'); inlay.addColorStop(1, '#a8781c');
    ctx.strokeStyle = inlay; ctx.lineWidth = 2.5;
    ctx.strokeRect(13, 13, size - 26, size - 26);
    ctx.lineWidth = 1; ctx.globalAlpha = .55;
    ctx.strokeRect(20, 20, size - 40, size - 40);
    ctx.globalAlpha = 1;

    // Wood base
    ctx.fillStyle = '#c79b5e';
    ctx.fillRect(MARGIN - 6, MARGIN - 6, PLAY_AREA + 12, PLAY_AREA + 12);

    // Wood grain
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 280; i++) {
      const y = Math.random() * (PLAY_AREA + 20) + MARGIN - 10;
      const w = Math.random() * PLAY_AREA * 0.6 + PLAY_AREA * 0.2;
      const x = (size - w) / 2 + (Math.random() - 0.5) * 40;
      ctx.strokeStyle = Math.random() < 0.5 ? '#7a4e2a' : '#e6c88a';
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 1; j <= 24; j++) {
        ctx.lineTo(x + (w / 24) * j, y + (Math.random() - 0.5) * 6);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Frame bevel
    ctx.strokeStyle = '#2a1a0e';
    ctx.lineWidth = 8;
    ctx.strokeRect(MARGIN - 4, MARGIN - 4, PLAY_AREA + 8, PLAY_AREA + 8);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(MARGIN, MARGIN, PLAY_AREA, PLAY_AREA);

    // Play surface
    ctx.fillStyle = 'rgba(230,205,165,0.06)';
    ctx.fillRect(MARGIN, MARGIN, PLAY_AREA, PLAY_AREA);

    // Corner pockets
    for (const p of POCKETS) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, POCKET_R + 3);
      g.addColorStop(0, '#080503');
      g.addColorStop(0.65, '#1a0f08');
      g.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R + 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center circle and cross
    const cx = size / 2;
    const cy = size / 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.stroke();

    // Rosette around the centre
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(120,26,30,.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,30,12,.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 ? 'rgba(150,32,40,.3)' : 'rgba(70,36,14,.26)';
      ctx.beginPath(); ctx.moveTo(0, -86); ctx.quadraticCurveTo(17, -50, 0, -16); ctx.quadraticCurveTo(-17, -50, 0, -86); ctx.fill();
    }
    ctx.restore();

    // Diagonal pocket lines converging at the center (queen sits on the intersection)
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (const p of POCKETS) {
      const angle = Math.atan2(cy - p.y, cx - p.x);
      const startDist = 58;
      const endDist = 22;
      const sx = p.x + Math.cos(angle) * startDist;
      const sy = p.y + Math.sin(angle) * startDist;
      const ex = cx - Math.cos(angle) * endDist;
      const ey = cy - Math.sin(angle) * endDist;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // Baselines (foul/rebaseline lines) — vivid red dashed lines near each border
    const base1 = MARGIN + BASELINE_OFFSET;
    const base2 = size - MARGIN - BASELINE_OFFSET;
    const lineInset = 26;
    ctx.save();
    ctx.setLineDash([10, 7]);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(220, 45, 65, 0.92)';
    ctx.shadowColor = 'rgba(220, 45, 65, 0.55)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(MARGIN + lineInset, base1);
    ctx.lineTo(size - MARGIN - lineInset, base1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(MARGIN + lineInset, base2);
    ctx.lineTo(size - MARGIN - lineInset, base2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    // White inner highlight for contrast against dark wood grain
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(MARGIN + lineInset, base1 + 1);
    ctx.lineTo(size - MARGIN - lineInset, base1 + 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(MARGIN + lineInset, base2 - 1);
    ctx.lineTo(size - MARGIN - lineInset, base2 - 1);
    ctx.stroke();
    ctx.restore();

    // Red circles at both ends of each line
    for (const bx of [MARGIN + lineInset + 12, size - MARGIN - lineInset - 12]) for (const by of [base1, base2]) {
      ctx.fillStyle = '#c79b5e'; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(200,40,58,.88)'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,20,12,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.stroke();
    }

    // Corner arcs
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (const p of POCKETS) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 55, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Vignette, baked in once instead of a full-board gradient every frame
    const vg = ctx.createRadialGradient(size / 2, size / 2, size * 0.35, size / 2, size / 2, size * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, size, size);

    return c;
  }

  draw(state) {
    if (!this.ctx) return;
    if (this.flip && state.coins) state = turned(state);
    const ctx = this.ctx;
    const size = this.cssSize || this.canvas.clientWidth;
    const scale = size / BOARD_SIZE;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.scale(scale, scale);
    const offsetX = (size / scale - BOARD_SIZE) / 2;
    const offsetY = (size / scale - BOARD_SIZE) / 2;
    ctx.translate(offsetX, offsetY);

    // Shake
    const shake = state.shakeAmount || 0;
    if (shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // Board
    if (!this.boardTexture) this.boardTexture = this._createBoardTexture();
    ctx.drawImage(this.boardTexture, 0, 0, BOARD_SIZE, BOARD_SIZE);

    // Guides
    if (state.phase !== 'over') {
      this._drawPlacementGuide(ctx, state);
      this._drawAimGuide(ctx, state);
      this._drawAiPreview(ctx, state);
    }

    // Coins
    const currentSide = state.turn ? getPlayerSide(state, state.turn) : null;
    for (const coin of state.coins) {
      if (!coin.active) continue;
      const highlight = state.mode === 'local' && coin.side === currentSide;
      this._drawCoin(ctx, coin, highlight);
    }

    // Striker
    if (state.striker.active) {
      this._drawStriker(ctx, state.striker, state);
    }

    // Particles
    this._drawParticles(ctx);

    ctx.restore();
  }

  // Coins are pre-drawn once per colour at the current board scale and reused every frame
  // (two radial gradients per coin per frame were the main cost on low-end phones).
  _coinSprite(color, r, highlight) {
    const k = ((this.cssSize || this.canvas.clientWidth || BOARD_SIZE) / BOARD_SIZE) * (this.dpr || 1);
    const key = `${color}${highlight ? 'h' : ''}${r}@${k.toFixed(3)}`;
    if (!this.sprites || this.spriteScale !== k) { this.sprites = {}; this.spriteScale = k; }
    if (this.sprites[key]) return this.sprites[key];
    const pad = 9;
    const S = (r + pad) * 2;
    const c = document.createElement('canvas');
    c.width = Math.ceil(S * k);
    c.height = Math.ceil(S * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    this._drawCoinRaw(g, { x: r + pad, y: r + pad, r, color }, highlight);
    return (this.sprites[key] = { c, pad, S });
  }

  _drawCoin(ctx, coin, highlight) {
    const sp = this._coinSprite(coin.color, coin.r, highlight);
    ctx.drawImage(sp.c, coin.x - coin.r - sp.pad, coin.y - coin.r - sp.pad, sp.S, sp.S);
  }

  _drawCoinRaw(ctx, coin, highlight) {
    ctx.save();

    let base, rim, shine, specWeight;
    if (coin.color === 'white') {
      base = '#f5f0e2'; rim = '#d4cab0'; shine = '#ffffff'; specWeight = 0.45;
    } else if (coin.color === 'black') {
      base = '#2a2a2a'; rim = '#151515'; shine = '#555555'; specWeight = 0.18;
    } else { // red queen
      base = '#d44050'; rim = '#8a1a26'; shine = '#ff6b7a'; specWeight = 0.35;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(coin.x + 2, coin.y + 2, coin.r, 0, Math.PI * 2);
    ctx.fill();

    // Body
    const g = ctx.createRadialGradient(
      coin.x - coin.r * 0.35, coin.y - coin.r * 0.35, coin.r * 0.1,
      coin.x, coin.y, coin.r
    );
    g.addColorStop(0, shine);
    g.addColorStop(0.55, base);
    g.addColorStop(1, rim);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.r, 0, Math.PI * 2);
    ctx.fill();

    // Rim stroke
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.r - 1, 0, Math.PI * 2);
    ctx.stroke();

    // Shine overlay
    const sg = ctx.createRadialGradient(
      coin.x - coin.r * 0.4, coin.y - coin.r * 0.45, 0,
      coin.x, coin.y, coin.r
    );
    sg.addColorStop(0, `rgba(255,255,255,${specWeight})`);
    sg.addColorStop(0.45, `rgba(255,255,255,${specWeight * 0.2})`);
    sg.addColorStop(1, 'rgba(0,0,0,0.1)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.r, 0, Math.PI * 2);
    ctx.fill();

    if (highlight) {
      ctx.strokeStyle = 'rgba(232,188,79,0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, coin.r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawStriker(ctx, striker, state) {
    ctx.save();

    const isPlayerTurn = state.turn === striker.side && state.inputEnabled && !state.aiThinking;
    if (isPlayerTurn) {
      ctx.shadowColor = 'rgba(232,188,79,0.55)';
      ctx.shadowBlur = 14;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(striker.x + 2, striker.y + 2, striker.r, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(
      striker.x - striker.r * 0.3, striker.y - striker.r * 0.3, striker.r * 0.05,
      striker.x, striker.y, striker.r
    );
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#e8e4d8');
    g.addColorStop(0.7, '#c8b898');
    g.addColorStop(1, '#8a7a5a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#b89a50';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r * 0.65, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#8a6a30';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r - 1, 0, Math.PI * 2);
    ctx.stroke();

    // Shine
    const sg = ctx.createRadialGradient(
      striker.x - striker.r * 0.35, striker.y - striker.r * 0.38, 0,
      striker.x, striker.y, striker.r
    );
    sg.addColorStop(0, 'rgba(255,255,255,0.42)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    sg.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(striker.x, striker.y, striker.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawAimGuide(ctx, state) {
    if (!state.dragStart || !state.dragCurrent || state.phase !== 'aim') return;
    const dx = state.dragStart.x - state.dragCurrent.x, dy = state.dragStart.y - state.dragCurrent.y, dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const p = pullPower(dist), s = state.striker;
    if (!p) { // too short: letting go here cancels
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      return;
    }
    this._drawShotLine(ctx, state, dx / dist, dy / dist, p);
  }

  // The path to the first coin (one cushion included), where the striker will be when it
  // hits, and where that coin goes. Behind the striker: the pull, longer for more power.
  _drawShotLine(ctx, state, nx, ny, power) {
    const s = state.striker, path = tracePath(s, nx, ny, state.coins), hot = `hsl(${Math.round(130 - 125 * power)},90%,60%)`;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 7;
    const line = () => { ctx.beginPath(); path.pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); };
    line();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.2; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -(performance.now() / 28) % 21; line(); ctx.setLineDash([]);
    if (path.hit) {
      const g = path.pts[path.pts.length - 1], h = path.hit, len = 46 + 74 * power;
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(g.x, g.y, s.r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 7;
      const x1 = h.x + h.nx * (h.r + 2), y1 = h.y + h.ny * (h.r + 2), x2 = h.x + h.nx * (h.r + len), y2 = h.y + h.ny * (h.r + len);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#ffd56b'; ctx.lineWidth = 3.5; ctx.stroke();
      const a = Math.atan2(h.ny, h.nx);
      ctx.fillStyle = '#ffd56b'; ctx.beginPath(); ctx.moveTo(x2 + h.nx * 11, y2 + h.ny * 11); ctx.lineTo(x2 + Math.cos(a + 2.4) * 11, y2 + Math.sin(a + 2.4) * 11); ctx.lineTo(x2 + Math.cos(a - 2.4) * 11, y2 + Math.sin(a - 2.4) * 11); ctx.fill();
    }
    // Power ring round the striker
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 11, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hot; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * power); ctx.stroke();
    ctx.restore();
  }

  // Your turn: arrows beside the striker show that it slides.
  _drawPlacementGuide(ctx, state) {
    if (state.phase !== 'place' || state.aiThinking || !state.inputEnabled || state.aiPreview) return;
    const s = state.striker, t = (performance.now() % 1300) / 1300, push = Math.sin(t * Math.PI) * 6;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,214,107,.95)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 5;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 5;
    for (const d of [-1, 1]) {
      const x = s.x + d * (s.r + 20 + push);
      if (x < MARGIN + 6 || x > BOARD_SIZE - MARGIN - 6) continue;
      ctx.beginPath(); ctx.moveTo(x, s.y - 9); ctx.lineTo(x + d * 9, s.y); ctx.lineTo(x, s.y + 9); ctx.stroke();
    }
    ctx.restore();
  }

  _drawAiPreview(ctx, state) {
    const p = state.aiPreview;
    if (!p) return;
    const v = Math.hypot(p.vx, p.vy) || 1;
    this._drawShotLine(ctx, state, p.vx / v, p.vy / v, Math.min(1, v / 1500));
  }

  spawnParticles(x, y, color, count, spread = 2.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 3.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed * spread,
        vy: Math.sin(angle) * speed * spread,
        life: 0.35 + Math.random() * 0.55,
        maxLife: 0.9,
        color,
        r: 1.6 + Math.random() * 2.4,
      });
    }
  }

  spawnSparkle(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        color,
        r: 1.2 + Math.random() * 1.5,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.life -= dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  _drawParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(this.flip ? BOARD_SIZE - p.x : p.x, this.flip ? BOARD_SIZE - p.y : p.y, p.r * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
