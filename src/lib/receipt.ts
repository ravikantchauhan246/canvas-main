// Measure the tug in the printer's local axes, even when the case is tilted.
// Feed a little blank stock through the rollers, never scale the printed text.
export function paperPull(
  dx: number,
  dy: number,
  width: number,
  angle: number,
) {
  const x = dx * Math.cos(angle) + dy * Math.sin(angle);
  const y = dy * Math.cos(angle) - dx * Math.sin(angle);
  const threshold = Math.max(48, Math.min(94, width * 0.17));
  const progress = Math.max(0, y / threshold);
  const side = Math.tanh(x / (0.21 * width));
  return {
    feed: 10 * Math.tanh(progress),
    shear: 12 * side,
    curl: 34 * Math.tanh(Math.hypot(x, y) / threshold),
    ready: progress >= 1,
  };
}
