import * as T from "three";

export const cablePath = [
  [2.62, -0.935, -0.009],
  [2.78, -0.934, -0.009],
  [2.86, -0.852, -0.115],
  [2.865, -0.586, -0.37],
  [2.729, -0.19, -0.837],
  [2.61, 0.307, -1.29],
  [2.43, 0.741, -1.517],
  [2.23, 0.881, -1.586],
  [1.8, 0.895, -1.59],
];

// Discrete damped string about the cable's molded rest shape.
// Anchor both ends and let tension travel through the free spans at 120 Hz.
export function flex(mesh) {
  const geom = mesh.geometry;
  const {
    path,
    tubularSegments: segments,
    radialSegments: sides,
    radius,
  } = geom.parameters;
  const { position, normal } = geom.attributes;
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  const V = () => new T.Vector3();
  const n = 26,
    dt = 1 / 120;
  const make = (fn) => Array.from({ length: n + 1 }, (_, i) => fn(i));
  const rest = make((i) => path.getPointAt(i / n)),
    vel = make(V),
    delta = make(V),
    acc = make(V);
  const weight = make((i) => Math.sin((i * Math.PI) / n) ** 1.38);
  const centers = rest.map((p) => p.clone());
  const spline = new T.CatmullRomCurve3(centers);
  const point = V(),
    before = V(),
    after = V(),
    tangent = V(),
    binormal = V(),
    u = V(),
    normalAt = V();
  const drag = V(),
    offset = V(),
    want = V(),
    move = V();
  const angles = Array.from({ length: sides + 1 }, (_, j) => [
    Math.cos((2 * Math.PI * j) / sides),
    Math.sin((2 * Math.PI * j) / sides),
  ]);
  const samples = new Float32Array(216);
  let cursor = 0,
    carried = 0,
    sleeping = true,
    grip = -1,
    energy = 0;
  function deform() {
    for (let i = 0; i <= n; i++) centers[i].copy(rest[i]).add(delta[i]);
    // Transport a perpendicular frame along the centerline. Reuse the original
    // GPU buffers, including the original TubeGeometry UV and triangle order.
    u.set(0, 1, 0);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      spline.getPoint(t, point);
      spline.getPoint(Math.min(1, t + 0.001), after);
      spline.getPoint(Math.max(0, t - 0.001), before);
      tangent.subVectors(after, before).normalize();
      binormal.crossVectors(tangent, u).normalize();
      u.crossVectors(binormal, tangent).normalize();
      for (let j = 0; j <= sides; j++) {
        const [c, s] = angles[j],
          k = i * (sides + 1) + j;
        normalAt.copy(u).multiplyScalar(-c).addScaledVector(binormal, s);
        normal.setXYZ(k, normalAt.x, normalAt.y, normalAt.z);
        position.setXYZ(
          k,
          point.x + radius * normalAt.x,
          point.y + radius * normalAt.y,
          point.z + radius * normalAt.z,
        );
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    geom.computeBoundingSphere();
  }
  function step() {
    for (let i = 1; i < n; i++) {
      const a = acc[i]
        .copy(delta[i])
        .multiplyScalar(-115)
        .addScaledVector(vel[i], -4.7);
      a.addScaledVector(
        move
          .addVectors(delta[i - 1], delta[i + 1])
          .addScaledVector(delta[i], -2),
        2950,
      );
      a.addScaledVector(
        move.addVectors(vel[i - 1], vel[i + 1]).addScaledVector(vel[i], -2),
        19,
      );
      if (grip > 0) {
        // Distribute the pointer force across several sections to avoid kinks.
        const w = Math.exp(-((i - grip) ** 2) / 35);
        want
          .copy(drag)
          .multiplyScalar(
            Math.min(1, weight[i] / Math.max(0.23, weight[grip])),
          );
        a.addScaledVector(want.sub(delta[i]), w * 2000).addScaledVector(
          vel[i],
          -w * 70,
        );
      }
    }
    let peak = 0;
    for (let i = 1; i < n; i++) {
      const v = vel[i],
        d = delta[i];
      v.addScaledVector(acc[i], dt);
      d.addScaledVector(v, dt);
      // Limit the bend near the plugs and keep the jacket outside the case.
      const max = weight[i] * 0.88;
      if (d.lengthSq() > max * max) {
        d.setLength(max);
        const outward = v.dot(d);
        if (outward > 0) v.addScaledVector(d, -outward / (max * max));
      }
      const z = rest[i].z + d.z;
      const xmin =
        z > -0.62
          ? 2.46
          : z > -0.97
            ? 2.46 + (z + 0.62) * 1.6
            : 1.9 + (z + 0.97) * 0.26;
      if (rest[i].x + d.x < xmin) {
        d.x = xmin - rest[i].x;
        if (v.x < 0) v.x *= -0.37;
      }
      peak = Math.max(peak, d.lengthSq() + v.lengthSq() * 0.006);
    }
    energy = Math.sqrt(peak);
    if (peak < 0.000001 && grip < 0) {
      for (let i = 1; i < n; i++) {
        vel[i].setScalar(0);
        delta[i].setScalar(0);
      }
      energy = 0;
      sleeping = true;
    }
  }
  function advance(sec) {
    carried += Math.min(0.1, sec);
    let changed = false;
    while (carried >= dt - 1e-10) {
      carried -= dt;
      if (!sleeping) {
        step();
        changed = true;
      }
      const m = delta[13];
      samples[cursor] = T.MathUtils.clamp(
        (m.x * 0.95 + m.y * 0.75 - m.z * 0.8) * 1.25,
        -1,
        1,
      );
      cursor = (cursor + 1) % samples.length;
    }
    if (changed) deform();
    return changed;
  }
  function kick(x = 8.5, y = 1.4, z = -2.7, at = 0.54) {
    if (grip > 0) return;
    move.set(x, y, z);
    for (let i = 1; i < n; i++) {
      vel[i]
        .addScaledVector(
          move,
          weight[i] * (0.32 + 0.68 * Math.exp(-((i / n - at) ** 2) * 24)),
        )
        .clampLength(0, 12);
    }
    sleeping = false;
  }
  function begin(t) {
    grip = T.MathUtils.clamp(Math.round(t * n), 4, n - 4);
    offset.copy(delta[grip]);
    drag.copy(offset);
    sleeping = false;
  }
  function pull(amount) {
    drag.copy(offset).add(amount).clampLength(0, 0.84);
  }
  function end() {
    // A quick flick can begin and end between two animation frames.
    if (grip > 0 && drag.distanceTo(delta[grip]) > 0.053) {
      for (let i = 0; i < 4; i++) step();
    }
    grip = -1;
  }
  function settle() {
    grip = -1;
    energy = 0;
    sleeping = true;
    carried = 0;
    samples.fill(0);
    for (const v of [...delta, ...vel]) v.setScalar(0);
    deform();
  }
  deform();
  return {
    advance,
    kick,
    begin,
    pull,
    end,
    settle,
    centers,
    samples,
    get cursor() {
      return cursor;
    },
    get level() {
      return energy;
    },
    get held() {
      return grip > 0;
    },
    get moving() {
      return !sleeping;
    },
  };
}
