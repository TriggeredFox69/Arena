/* === Carrom Shot — striker placement and drag-to-shoot utilities === */

import { MAX_POWER, WALL_RESTITUTION, BOARD_SIZE, MARGIN } from '../state.js';

export const FULL_PULL = 210; // board units of pull for full power (about a third of the board)
export const MIN_PULL = 18;   // a shorter pull cancels the shot

// Pull distance to power. Slightly curved, so soft shots are easy to hit.
export function pullPower(dist) {
  if (dist < MIN_PULL) return 0;
  const t = Math.min(1, (dist - MIN_PULL) / (FULL_PULL - MIN_PULL));
  return 0.08 + 0.92 * Math.pow(t, 1.2);
}

export function dragToShot(striker, dragStart, dragCurrent) {
  const dx = dragStart.x - dragCurrent.x;
  const dy = dragStart.y - dragCurrent.y;
  const dist = Math.hypot(dx, dy);
  const power = pullPower(dist);
  if (!power) return null;
  return { vx: (dx / dist) * power * MAX_POWER, vy: (dy / dist) * power * MAX_POWER, power };
}

export function shotPower(striker, dragStart, dragCurrent) {
  return pullPower(Math.hypot(dragStart.x - dragCurrent.x, dragStart.y - dragCurrent.y));
}

// Where the striker goes: up to two straight runs (one cushion), ending at the first
// coin it touches, plus the direction that coin will take.
export function tracePath(striker, nx, ny, coins) {
  const pts = [{ x: striker.x, y: striker.y }], lo = MARGIN + striker.r, hi = BOARD_SIZE - MARGIN - striker.r;
  let x = striker.x, y = striker.y;
  for (let leg = 0; leg < 2; leg++) {
    const tx = nx > 0 ? (hi - x) / nx : nx < 0 ? (lo - x) / nx : Infinity;
    const ty = ny > 0 ? (hi - y) / ny : ny < 0 ? (lo - y) / ny : Infinity;
    let best = Math.min(tx, ty), hit = null;
    for (const c of coins) {
      if (!c.active) continue;
      const ox = c.x - x, oy = c.y - y, along = ox * nx + oy * ny, R = striker.r + c.r;
      if (along <= 0) continue;
      const off = ox * ox + oy * oy - along * along;
      if (off >= R * R) continue;
      const t = along - Math.sqrt(R * R - off);
      if (t >= 0 && t < best) { best = t; hit = c; }
    }
    x += nx * best; y += ny * best;
    pts.push({ x, y });
    if (hit) { const d = Math.hypot(hit.x - x, hit.y - y) || 1; return { pts, hit: { x: hit.x, y: hit.y, r: hit.r, nx: (hit.x - x) / d, ny: (hit.y - y) / d } }; }
    if (tx < ty) nx = -nx * WALL_RESTITUTION; else ny = -ny * WALL_RESTITUTION;
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  }
  return { pts, hit: null };
}

export function shotVectorFromAim(striker, targetX, targetY, powerRatio) {
  const dx = targetX - striker.x;
  const dy = targetY - striker.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;
  const speed = Math.max(40, powerRatio * MAX_POWER);
  return { vx: (dx / dist) * speed, vy: (dy / dist) * speed };
}
