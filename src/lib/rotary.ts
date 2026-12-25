export function dialIndex(position: number, count: number) {
  return ((position % count) + count) % count;
}

// Direct key presses take the shorter turn, even after multiple revolutions.
export function stepsTo(position: number, target: number, count: number) {
  const difference = target - dialIndex(position, count);
  return Math.abs(difference) <= count / 2
    ? difference
    : difference - Math.sign(difference) * count;
}

// Work in screen coordinates, where positive angles turn clockwise.
export function rotaryDrag(
  count: number,
  bounds: { left: number; top: number; width: number; height: number },
  startX: number,
  startY: number,
) {
  const cx = bounds.left + bounds.width / 2;
  const cy = bounds.top + bounds.height / 2;
  const deadZone = Math.max(4, Math.min(bounds.width, bounds.height) * 0.12);
  let lastX = startX - cx;
  let lastY = startY - cy;
  let offset = 0;

  return (clientX: number, clientY: number) => {
    const x = clientX - cx;
    const y = clientY - cy;
    // The signed angle between successive vectors crosses ±π seamlessly.
    const angle = Math.atan2(lastX * y - lastY * x, lastX * x + lastY * y);
    // Re-anchor when the finger crosses the centre instead of jumping half a turn.
    if (
      Math.hypot(lastX, lastY) > deadZone &&
      Math.hypot(x, y) > deadZone &&
      Math.abs(angle) < Math.PI * 0.85
    ) {
      offset += (angle * count) / (2 * Math.PI);
    } else {
      offset = 0;
    }
    lastX = x;
    lastY = y;
    // A small margin around half a step prevents jitter between neighbours.
    const steps = Math.sign(offset) * Math.floor(Math.abs(offset) + 0.45);
    offset -= steps;
    return { steps, offset };
  };
}
