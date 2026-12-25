// Lengths are in card widths, time in seconds and angles in radians.
// A rigid pass hangs from a spring. Its orientation and the middle of the
// ribbon have their own inertia so they can trail the motion of the clip.
export const height = 1.41;
const restAngle = (-5 * Math.PI) / 180;
const pivot = 0.64; // centre to the rivet
const clasp = 0.15; // rivet to the strap inside the metal clip
const homeX = -height * Math.sin(restAngle);
const homeY = height * (Math.cos(restAngle) - 1);
const step = 1 / 120;

function limit(value: number, max: number) {
  return Math.max(-max, Math.min(value, max));
}

// Track small pulls exactly, then progressively resist near the edge.
function resist(value: number, max: number) {
  const free = max * 0.55;
  if (Math.abs(value) <= free) return value;
  const span = max - free;
  return (
    Math.sign(value) *
    (free + span * Math.tanh((Math.abs(value) - free) / span))
  );
}

export type Bounds = {
  drop: number;
  left: number;
  right: number;
  down: number;
};

export function lanyard(bounds: Bounds) {
  const { drop, left, right, down } = bounds;
  const up = Math.min(0.68, (drop - pivot) * 0.64);
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0;
  let angle = 0,
    spin = 0,
    mid = 0,
    midSpeed = 0;
  let remainder = 0,
    moving = false;
  let grip: {
    fromX: number;
    fromY: number;
    offsetX: number;
    offsetY: number;
    angle: number;
    dx: number;
    dy: number;
    last: number;
  } | null = null;

  function begin(offsetX: number, offsetY: number, time: number) {
    grip = {
      fromX: x,
      fromY: y,
      offsetX,
      offsetY,
      angle,
      dx: 0,
      dy: 0,
      last: time,
    };
    vx = vy = spin = 0;
  }

  // Rotate about the grabbed point, including when caught mid-swing.
  function follow() {
    if (!grip) return;
    const { fromX, fromY, offsetX, offsetY, dx, dy } = grip;
    const c = Math.cos(angle - grip.angle) - 1;
    const s = Math.sin(angle - grip.angle);
    const px = dx - c * offsetX + s * offsetY;
    const py = dy - s * offsetX - c * offsetY;
    x =
      fromX +
      resist(px, Math.max(0.001, px < 0 ? left + fromX : right - fromX));
    y = fromY + resist(py, Math.max(0.001, py < 0 ? up + fromY : down - fromY));
  }

  function pull(dx: number, dy: number, time: number) {
    if (!grip) return;
    const dt = Math.max(time - grip.last, 1 / 240);
    const previousX = x,
      previousY = y;
    grip.dx = dx;
    grip.dy = dy;
    grip.last = time;
    follow();
    const weight = 1 - Math.exp(-dt * 32);
    vx += ((x - previousX) / dt - vx) * weight;
    vy += ((y - previousY) / dt - vy) * weight;
    moving = true;
  }

  function release(time: number, cancelled = false) {
    if (!grip) return;
    // Holding still before letting go must not replay an earlier flick.
    const impulse = cancelled
      ? 0
      : Math.exp(-Math.max(0, time - grip.last) * 32);
    vx = limit(vx * impulse, 3.2);
    vy = limit(vy * impulse, 3.4);
    grip = null;
    moving = true;
  }

  function integrate() {
    if (!grip) {
      // Gravity pulls the pass back through the centre. Tension acts along
      // the band, so the vertical bounce is quicker than the sideways swing.
      const length = Math.hypot(x, drop + y);
      const nx = x / length,
        ny = (drop + y) / length;
      const stretch = length - drop;
      const tension = 170 * stretch + 2.8 * (vx * nx + vy * ny);
      vx -= (86 * x + 5.6 * vx + tension * nx) * step;
      vy -= (86 * y + 5.6 * vy + tension * ny) * step;
      x += vx * step;
      y += vy * step;
    }
    const torque = grip ? (grip.offsetX * y - grip.offsetY * x) * 0.52 : 0;
    const target = limit(-0.66 * Math.atan2(x, drop + y) + torque, 0.52);
    spin += (195 * (target - angle) - (grip ? 20 : 8.5) * spin) * step;
    angle += spin * step;
    follow();

    const clipX =
      x + pivot * (Math.sin(restAngle + angle) - Math.sin(restAngle));
    midSpeed += (490 * (clipX / 2 - mid) - 23 * midSpeed) * step;
    mid += midSpeed * step;

    // A held pass can sleep too. The next pull or release wakes it.
    if (
      grip &&
      Math.abs(target - angle) +
        Math.abs(spin) +
        Math.abs(clipX / 2 - mid) +
        Math.abs(midSpeed) <
        0.0002
    ) {
      moving = false;
    }
  }

  function advance(seconds: number) {
    if (!moving) return false;
    remainder += Math.min(Math.max(seconds, 0), 0.1);
    while (moving && remainder + 1e-10 >= step) {
      integrate();
      remainder -= step;
    }
    if (
      !grip &&
      Math.max(
        Math.abs(x),
        Math.abs(y),
        Math.abs(angle),
        Math.abs(mid),
        Math.abs(vx) / 10,
        Math.abs(vy) / 10,
        Math.abs(spin) / 10,
        Math.abs(midSpeed) / 10,
      ) < 0.00045
    ) {
      x = y = vx = vy = angle = spin = mid = midSpeed = remainder = 0;
      moving = false;
    }
    if (!moving) remainder = 0;
    return moving;
  }

  function pose() {
    const rotation = restAngle + angle;
    const cx = homeX + x,
      cy = homeY + y;
    const ax = homeX + drop * Math.tan(restAngle),
      ay = homeY - drop;
    const pinX = cx + pivot * Math.sin(rotation),
      pinY = cy - pivot * Math.cos(rotation);
    const dx = pinX - ax,
      dy = pinY - ay;
    const length = Math.hypot(dx, dy);
    const rest = drop / Math.cos(restAngle) - pivot;
    // Elastic recoil sends a small wave up the strap. When lifted, extra
    // fabric bows to one side instead of collapsing onto the buckle.
    const lag = mid - (pinX - homeX - pivot * Math.sin(restAngle)) / 2;
    const bow = limit(
      1.6 * lag + 0.48 * Math.max(0, 1 - length / rest),
      length * 0.19,
    );
    const mx = (ax + pinX) / 2 + (bow * dy) / length;
    const my = (ay + pinY) / 2 - (bow * dx) / length;
    // The ribbon enters the clasp along its tangent. Only the card twists
    // out of plane, around the same rivet, as the band catches up.
    const tangent = Math.atan2(mx - pinX, pinY - my);
    const hinge = tangent - rotation;
    const bx = pinX + clasp * Math.sin(tangent);
    const by = pinY - clasp * Math.cos(tangent);
    const stretch = Math.hypot(bx - ax, by - ay) / (rest - clasp);
    const twist = limit(0.36 * angle + 1.5 * lag, 0.26);
    return { cx, cy, rotation, twist, hinge, ax, ay, mx, my, bx, by, stretch };
  }

  return { begin, pull, release, advance, pose };
}
