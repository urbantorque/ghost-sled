import { POWER } from '../sim/core';

// The power-ups' pictures (sim/core.ts CAUGHT): on the medal over the ghost that carries one (carried.ts), and in the
// lantern once it is yours (ui/hud.ts). One drawing for both, so the thing taken is the thing held.

/** Bold enough for a medal 30 px across, one colour on clear in a 64 square: a breaking wave of snow, a pair of spread
 *  wings, and an arrow running up a wall. */
export function drawSign(g: CanvasRenderingContext2D, id: number, size: number, ink = '#fff'): void {
  g.save();
  g.scale(size / 64, size / 64);
  g.fillStyle = g.strokeStyle = ink;
  g.lineCap = g.lineJoin = 'round';
  if (id === POWER.wave) {
    g.beginPath();
    g.moveTo(4, 53);
    g.bezierCurveTo(8, 26, 24, 9, 44, 11);
    g.bezierCurveTo(56, 12, 62, 22, 59, 32);
    g.bezierCurveTo(54, 24, 45, 23, 41, 30);
    g.bezierCurveTo(37, 39, 46, 48, 60, 53);
    g.closePath();
    g.fill();
  } else if (id === POWER.wings) {
    for (const side of [-1, 1]) {
      g.save();
      g.translate(32, 0);
      g.scale(side, 1);
      g.beginPath();
      // (Spread level, with three feathers: drooping from the middle, the pair read as two eyes.)
      g.moveTo(0, 25);
      g.bezierCurveTo(6, 17, 18, 13, 32, 15);
      g.bezierCurveTo(32, 21, 30, 25, 26, 27);
      g.bezierCurveTo(27, 31, 24, 35, 19, 36);
      g.bezierCurveTo(19, 41, 14, 44, 9, 43);
      g.bezierCurveTo(7, 47, 4, 50, 0, 51);
      g.closePath();
      g.fill();
      g.restore();
    }
  } else {
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(7, 53);
    g.lineTo(24, 53);
    g.bezierCurveTo(42, 53, 48, 42, 48, 26);
    g.stroke();
    g.beginPath();
    g.moveTo(48, 5);
    g.lineTo(62, 28);
    g.lineTo(34, 28);
    g.closePath();
    g.fill();
  }
  g.restore();
}
