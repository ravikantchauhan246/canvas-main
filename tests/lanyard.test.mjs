import { test } from "node:test";
import assert from "node:assert/strict";
import { lanyard } from "../src/lib/lanyard.ts";

const bounds = { drop: 1.5, left: 1, right: 0.55, down: 0.48 };

function advance(model, seconds, fps = 60) {
  for (let i = 0; i < Math.round(seconds * fps); i++) model.advance(1 / fps);
  return model.pose();
}

test("the pass follows both pointer axes and leaves the top of the strap pinned", () => {
  const model = lanyard(bounds);
  const rest = model.pose();
  model.begin(0, 0, 0);
  for (const [dx, dy] of [
    [0, 0.24],
    [0.25, 0],
    [-0.22, 0.24],
    [0.15, -0.2],
  ]) {
    model.pull(dx, dy, 0.1);
    const pose = advance(model, 0.5);
    assert.ok(Math.abs(pose.cx - rest.cx - dx) < 1e-6);
    assert.ok(Math.abs(pose.cy - rest.cy - dy) < 1e-6);
    assert.equal(pose.ax, rest.ax);
    assert.equal(pose.ay, rest.ay);
    if (dy > 0) assert.ok(pose.stretch > 1.2);
    if (dy < 0) assert.ok(pose.stretch < 1);
  }
});

test("release rebounds past home and settles exactly, at 30, 60 and 120 Hz", () => {
  const traces = [30, 60, 120].map((fps) => {
    const model = lanyard(bounds);
    const rest = model.pose();
    model.begin(0, 0, 0);
    model.pull(0.42, 0.4, 0.25);
    advance(model, 0.5, fps);
    model.release(0.75);
    const trace = Array.from({ length: 30 }, () => advance(model, 0.1, fps));
    assert.ok(trace.some((p) => p.cy < rest.cy - 0.08));
    assert.ok(trace.some((p) => p.cx < rest.cx - 0.06));
    assert.ok(trace.some((p) => Math.abs(p.hinge) > 0.02));
    assert.equal(model.advance(1 / fps), false);
    assert.deepEqual(model.pose(), rest);
    return trace;
  });
  assert.deepEqual(traces[0], traces[1]);
  assert.deepEqual(traces[0], traces[2]);
});

test("a fast flick carries momentum, but holding still or cancelling discards it", () => {
  const fly = (pause, cancelled = false) => {
    const model = lanyard(bounds);
    model.begin(0, 0, 0);
    model.pull(0.1, 0, 0.025);
    const grab = model.pose();
    advance(model, pause);
    model.release(0.025 + pause, cancelled);
    return advance(model, 0.05).cx - grab.cx;
  };
  assert.ok(fly(0) > 0.05);
  assert.ok(fly(0.3) < 0);
  assert.ok(fly(0, true) < 0);
});

test("an extreme pull stays bounded and can be caught mid-swing without jumping", () => {
  const model = lanyard(bounds);
  const home = model.pose();
  for (const sign of [-1, 1]) {
    model.begin(0.38, 0.28, 0);
    model.pull(sign * 800, sign * 400, 1 / 120);
    const peak = advance(model, 0.3);
    assert.ok(
      peak.cx - home.cx <= bounds.right && peak.cx - home.cx >= -bounds.left,
    );
    assert.ok(peak.cy - home.cy <= bounds.down);
    assert.ok(Object.values(peak).every(Number.isFinite));
    model.release(0.31);
    const caught = advance(model, 0.15);
    model.begin(-0.27, 0.33, 0.46);
    model.pull(0, 0, 0.46);
    assert.deepEqual(model.pose(), caught);
    model.pull(0.2, -0.08, 0.51);
    model.release(0.51);
    assert.deepEqual(advance(model, 3), home);
  }
});

test("the pass and strap hang on the centreline at rest and during the entrance", () => {
  const model = lanyard(bounds);
  const upright = () => {
    const { cx, rotation, ax, mx, bx, hinge } = model.pose();
    assert.ok([cx, rotation, ax, mx, bx, hinge].every((n) => n === 0));
  };
  upright();
  model.begin(0, 0, 0);
  model.pull(0, -0.16, 0.1);
  model.release(0.1, true);
  for (let i = 0; i < 180; i++) {
    model.advance(1 / 60);
    upright();
  }
});
