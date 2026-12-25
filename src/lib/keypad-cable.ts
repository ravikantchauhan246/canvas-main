// Positions are in hundredths of the case width, starting inside the boot.
const rest = [
  [27.5, -6],
  [27.5, -9],
  [27.9, -13],
  [29.5, -16.6],
  [33, -19],
  [38, -19.8],
  [44, -19.4],
  [50, -18.2],
  [56, -16.5],
  [62, -14.7],
  [68, -13.1],
  [74, -12],
  [80, -11.7],
  [86, -11.9],
  [92, -12.7],
  [98, -14.3],
  [104, -16.5],
  [110, -19.4],
  [116, -22.7],
  [122, -26.7],
  [130, -31],
  [140, -35],
  [152, -40],
  [164, -49],
  [176, -66],
  [184, -95],
];

const step = 1 / 120;
const last = rest.length - 1;
const clamp = (x: number, max: number) => Math.max(-max, Math.min(x, max));

export function keypadCable() {
  // Springs act on displacement from the molded shape. Keep the first two
  // points fixed so the wire always exits straight out of the connector.
  const nodes = rest.map(([x, y]) => ({
    x,
    y,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
    startX: 0,
    startY: 0,
    weight: 0,
  }));
  let grip = -1,
    carry = 0;
  function path() {
    let d = `M${nodes[0].x} ${nodes[0].y}`;
    for (let i = 1; i < last; i++) {
      const a = nodes[i],
        b = nodes[i + 1];
      const x = a.x + a.dx,
        y = a.y + a.dy;
      d += `Q${x} ${y} ${(x + b.x + b.dx) / 2} ${(y + b.y + b.dy) / 2}`;
    }
    return d + `L${nodes[last].x} ${nodes[last].y}`;
  }
  function begin(x: number, y: number) {
    let distance = Infinity;
    for (let i = 2; i < last; i++) {
      const n = nodes[i];
      const d = Math.hypot(x - n.x - n.dx, y - n.y - n.dy);
      if (d < distance) {
        distance = d;
        grip = i;
      }
    }
    // Catch a rebounding cable wherever it is, without snapping it to rest.
    for (let i = 2; i < last; i++) {
      const n = nodes[i];
      n.startX = n.dx;
      n.startY = n.dy;
      n.weight = Math.exp(-((i - grip) ** 2) / 26) * Math.min(1, (i - 1) / 4);
    }
  }
  function pull(x: number, y: number) {
    if (grip < 0) return;
    // Spread the hold over the jacket. A short span near the plug resists more.
    const dx = clamp(x, Math.min(22, grip * 2.2));
    const dy = clamp(y, Math.min(16, grip * 2.1));
    for (let i = 2; i < last; i++) {
      const n = nodes[i];
      n.dx = clamp(n.startX + dx * n.weight, 22);
      n.dy = Math.min(-1.7 - n.y, clamp(n.startY + dy * n.weight, 16));
      n.vx = n.vy = 0;
    }
  }
  function release(tap = false) {
    if (tap) {
      const at = grip < 0 ? 10 : grip;
      for (let i = 2; i < last; i++)
        nodes[i].vy = -118 * Math.exp(-((i - at) ** 2) / 14);
    }
    grip = -1;
  }
  function reset() {
    grip = -1;
    carry = 0;
    for (const n of nodes) n.dx = n.dy = n.vx = n.vy = 0;
  }
  function advance(seconds: number) {
    if (grip >= 0) return false;
    carry += Math.max(0, Math.min(0.1, seconds));
    while (carry >= step - 1e-10) {
      carry -= step;
      for (let i = 2; i < last; i++) {
        const a = nodes[i - 1],
          n = nodes[i],
          b = nodes[i + 1];
        n.vx +=
          step * (580 * (a.dx + b.dx - 2 * n.dx) - 145 * n.dx - 6.6 * n.vx);
        n.vy +=
          step * (580 * (a.dy + b.dy - 2 * n.dy) - 145 * n.dy - 6.6 * n.vy);
      }
      let peak = 0;
      for (let i = 2; i < last; i++) {
        const n = nodes[i];
        n.dx += step * n.vx;
        n.dy += step * n.vy;
        peak = Math.max(
          peak,
          Math.abs(n.dx),
          Math.abs(n.dy),
          Math.abs(n.vx) / 15,
          Math.abs(n.vy) / 15,
        );
      }
      if (peak < 0.025) {
        reset();
        return false;
      }
    }
    return true;
  }
  return { path, begin, pull, release, reset, advance };
}
