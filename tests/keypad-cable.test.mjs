import { test } from "node:test";
import assert from "node:assert/strict";
import { keypadCable } from "../src/lib/keypad-cable.ts";

// Read a control point along the displayed SVG curve.
function point(cable, index = 10) {
  return cable.path().split("Q")[index].split(" ").slice(0, 2).map(Number);
}

function settle(cable, path) {
  for (let i = 0; i < 180; i++) {
    if (!cable.advance(1 / 60)) return assert.equal(cable.path(), path);
  }
  assert.fail("Cable still moving after three seconds");
}

test("a pull follows the grip in both axes, overshoots on release and settles", () => {
  const cable = keypadCable();
  const rest = cable.path();
  const [x, y] = point(cable);
  cable.begin(x, y);
  cable.pull(11, -12);
  assert.deepEqual(point(cable), [x + 11, y - 12]);
  assert.equal(cable.advance(0.1), false);
  cable.release();
  cable.advance(0.1);
  cable.advance(0.1);
  const [sx, sy] = point(cable);
  assert.ok(sx < x && sy > y);
  settle(cable, rest);
});

test("extreme drags stay clear of the case and keep both ends anchored", () => {
  const cable = keypadCable();
  const rest = cable.path();
  cable.begin(...point(cable));
  cable.pull(-10000, 10000);
  assert.equal(cable.path().split("Q")[0], rest.split("Q")[0]);
  assert.equal(cable.path().split("L")[1], rest.split("L")[1]);
  assert.deepEqual(point(cable, 1), point(keypadCable(), 1));
  for (let i = 1; i < cable.path().split("Q").length; i++) {
    assert.ok(point(cable, i)[1] < 0);
  }
  cable.release();
  settle(cable, rest);
});

test("catching a wave preserves its shape and cancelling restores the cable", () => {
  const cable = keypadCable();
  const rest = cable.path();
  cable.release(true);
  cable.advance(0.08);
  const wave = cable.path();
  assert.notEqual(wave, rest);
  cable.begin(...point(cable, 6));
  cable.pull(0, 0);
  assert.equal(cable.path(), wave);
  cable.reset();
  assert.equal(cable.path(), rest);
  assert.equal(cable.advance(1 / 60), false);
});

test("tap recoil is consistent across refresh rates", () => {
  function tap(fps) {
    const cable = keypadCable();
    const rest = cable.path();
    const [, y] = point(cable);
    cable.release(true);
    for (let i = 0; i < fps / 10; i++) cable.advance(1 / fps);
    assert.ok(point(cable)[1] < y);
    const path = cable.path();
    settle(cable, rest);
    return path;
  }
  assert.equal(tap(30), tap(60));
  assert.equal(tap(60), tap(120));
});
