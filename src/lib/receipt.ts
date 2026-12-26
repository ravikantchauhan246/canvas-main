// The blade spans about 82 teeth across the paper. More of the load falls
// on each remaining tooth as the cut travels, with small variations in grip.
export const teeth = 82;
const breaks: number[] = [0];
for (let n = 1; n <= teeth; n++) {
  const load = 0.53 + (0.65 * n) / teeth;
  const resistance =
    1 +
    0.22 * Math.cos(n * 1.94) +
    0.19 * Math.sin(n * 0.39) +
    0.09 * Math.sin(n * 0.15);
  breaks.push(breaks[n - 1] + resistance / load);
}

export function paperPull(dx: number, dy: number, width: number, grip = 0.5) {
  const threshold = Math.max(48, Math.min(94, width * 0.17));
  const travel = Math.max(0, dy / threshold);
  const tension = Math.min(1, travel);
  // A downward pull near the right edge twists clockwise. A sideways
  // pull on the bottom of the slip produces the opposite torque.
  const moment = (grip - 0.5) * Math.max(0, dy) - dx * 0.65;
  return {
    tension,
    torque: Math.tanh((5 * moment) / threshold),
    shear: 0.14 * Math.tanh(dx / (0.18 * width)) * (1 - tension * tension),
    curl: 26 * Math.tanh(Math.hypot(dx, dy) / threshold),
    progress: Math.max(0, Math.min(0.88, (travel - 1) * 0.86)),
    fall: 0,
  };
}

// Work in paper widths. While cutting, rotate about the first intact
// tooth. The free edge separates while the rest stays behind the lip.
export function paperPose({
  tension,
  torque,
  progress,
  fall,
}: ReturnType<typeof paperPull>) {
  let tooth = 0;
  while (tooth < teeth && breaks[tooth + 1] <= progress * breaks[teeth])
    tooth++;
  const cut = tooth / teeth;
  const side = torque > 0 ? 1 : -1;
  const pivot = side === 1 ? 1 - cut : cut;
  const load = Math.min(1, Math.abs(torque) + cut * 4);
  const time = cut === 1 ? fall : 0;
  const angle =
    side * (0.052 * tension * load + 0.182 * cut + time * (0.32 - 0.44 * time));
  return {
    cut,
    side,
    angle,
    pivot,
    x: pivot * (1 - Math.cos(angle)) - side * 0.095 * time,
    y: -pivot * Math.sin(angle) + time * (0.4 + 2 * time),
    // Take up slack quickly, then resist the hand as the paper goes taut.
    feed: 0.078 * (1 - (1 - Math.max(0, tension)) ** 2),
    crease: load * Math.max(0, tension) * Math.min(1, (1 - cut) * 3.5),
  };
}
