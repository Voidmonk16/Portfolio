
export const PIPS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
};

function rng(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
}

export function drawDieFace(x, size, n) {
  const r = rng(n * 11);
  x.save();
  x.scale(size / 128, size / 128);
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 92);
  g.addColorStop(0, '#f7ecd2'); g.addColorStop(1, '#d8c192');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(120,80,30,${r() * .1})`; x.fillRect(r() * 128, r() * 128, 1, 1) }
  x.strokeStyle = 'rgba(110,70,20,.32)'; x.lineWidth = 6; x.strokeRect(4, 4, 120, 120);
  x.strokeStyle = 'rgba(255,250,230,.6)'; x.lineWidth = 2; x.strokeRect(10, 10, 108, 108);
  PIPS[n].forEach(([a, b]) => {
    const px = 32 + a * 32, py = 32 + b * 32, rad = n === 1 ? 17 : 10;
    const pg = x.createRadialGradient(px - 2, py - 2, 1, px, py, rad);
    pg.addColorStop(0, '#d8402c'); pg.addColorStop(1, '#6e0f12');
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    x.strokeStyle = 'rgba(40,5,5,.6)'; x.lineWidth = 1.5; x.stroke();
  });
  x.restore();
}