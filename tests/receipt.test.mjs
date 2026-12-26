import { test } from "node:test";
import assert from "node:assert/strict";
import { paperPull, paperPose, teeth } from "../src/lib/receipt.ts";

test("a short tug bends the paper without breaking it, and a long pull starts tearing", () => {
  for (const width of [282, 345, 513, 590]) {
    const short = paperPull(0, 24, width);
    const long = paperPull(0, 115, width);
    assert.ok(short.curl > 0 && paperPose(short).feed > 0);
    assert.equal(short.progress, 0);
    assert.ok(short.tension < 1 && long.tension === 1);
    assert.ok(paperPose(long).cut > 0);
    assert.equal(paperPull(0, -140, width).tension, 0);
    assert.equal(paperPull(200, 0, width).tension, 0);
  }
});

test("grip and lateral force choose the starting corner", () => {
  const left = paperPose(paperPull(0, 115, 500, 0.2));
  const right = paperPose(paperPull(0, 115, 500, 0.8));
  assert.ok(left.angle < 0 && right.angle > 0);
  assert.ok(Math.abs(left.angle + right.angle) < 1e-8);
  assert.ok(left.pivot < 0.5 && right.pivot > 0.5);
  assert.ok(paperPose(paperPull(50, 115, 500)).angle < 0);
  assert.ok(paperPose(paperPull(-50, 115, 500)).angle > 0);
  assert.ok(paperPull(53, 20, 500).shear > 0);
});

test("the tear advances one tooth at a time and keeps the uncut paper at the blade", () => {
  for (const torque of [-1, 0, 1]) {
    const pull = paperPull(0, 120, 500);
    let previous = 0;
    for (let step = 0; step <= 1000; step++) {
      const pose = paperPose({ ...pull, torque, progress: step / 1000 });
      const { cut, x, y, angle, pivot, side, feed } = pose;
      const tooth = Math.round(cut * teeth);
      assert.ok(tooth === previous || tooth === previous + 1);
      previous = tooth;
      assert.ok(Math.abs(x + Math.cos(angle) * pivot - pivot) < 1e-8);
      const edge = (u) => y + Math.sin(angle) * u;
      assert.ok(Math.abs(edge(pivot)) < 1e-8);
      const pinned = edge(side === 1 ? 0 : 1);
      assert.ok(pinned <= 0 && pinned >= -feed);
      if (cut > 0) assert.ok(edge(side === 1 ? 1 : 0) > 0);
    }
    assert.equal(previous, teeth);
  }
});

test("gravity takes over only after the final tooth releases", () => {
  const pull = paperPull(0, 800, 280);
  assert.ok(pull.progress < 1);
  assert.deepEqual(paperPose(pull), paperPose({ ...pull, fall: 0.2 }));
  const falling = (t) => paperPose({ ...pull, progress: 1, fall: t });
  assert.equal(falling(0).crease, 0);
  assert.ok(falling(0.3).y - falling(0.2).y > falling(0.2).y - falling(0.1).y);
});

test("large and small displays have reachable, bounded tear distances", () => {
  assert.ok(paperPull(0, 40, 180).tension < 1);
  assert.equal(paperPull(0, 95, 900).tension, 1);
  const edge = paperPull(1200, 900, 280);
  assert.ok(
    paperPose(edge).feed <= 0.078 && edge.shear === 0 && edge.curl <= 26,
  );
});
