import { test } from "node:test";
import assert from "node:assert/strict";
import { dialIndex, rotaryDrag, stepsTo } from "../src/lib/rotary.ts";

const bounds = { left: 70, top: 170, width: 60, height: 60 };
function point(degrees, radius = 26) {
  const angle = (degrees * Math.PI) / 180;
  return [100 + radius * Math.cos(angle), 200 + radius * Math.sin(angle)];
}

test("clockwise and reverse turns advance one skill at each stop through the angle seam", () => {
  const move = rotaryDrag(10, bounds, ...point(169));
  let position = 0;
  for (const direction of [1, -1]) {
    for (let i = 0; i < 20; i++) {
      const { steps, offset } = move(
        ...point(169 + (position + direction) * 36),
      );
      assert.equal(steps, direction);
      assert.ok(Math.abs(offset) < 1e-10);
      position += steps;
      assert.equal(
        dialIndex(position, 10),
        direction > 0 ? (i + 1) % 10 : 9 - (i % 10),
      );
    }
  }
  assert.equal(position, 0);
});

test("fast arcs can cross several stops and reverse without losing partial rotation", () => {
  const move = rotaryDrag(10, bounds, ...point(-90));
  const next = move(...point(20, 80));
  assert.equal(next.steps, 3);
  assert.ok(Math.abs(next.offset - 2 / 36) < 1e-10);
  assert.equal(move(...point(-52)).steps, -2);
  assert.equal(move(...point(-90)).steps, -1);
});

test("taps, jitter, and drags across the centre do not cause accidental jumps", () => {
  const move = rotaryDrag(10, bounds, ...point(0));
  for (const [degrees, radius] of [
    [0, 26],
    [3, 30],
    [0, 0],
    [180, 24],
    [0, 24],
    [17, 24],
    [19, 24],
  ]) {
    assert.ok(move(...point(degrees, radius)).steps === 0);
  }
  assert.equal(move(...point(21)).steps, 1);
  assert.ok(move(...point(17)).steps === 0);
  assert.equal(move(...point(15)).steps, -1);
});

test("keypad selections and wraparound keep the same dial positions after full turns", () => {
  assert.equal(dialIndex(-1, 10), 9);
  assert.equal(stepsTo(29, 0, 10), 1);
  assert.equal(stepsTo(-20, 9, 10), -1);
  for (let position = -30; position <= 30; position++) {
    for (let target = 0; target < 10; target++) {
      const delta = stepsTo(position, target, 10);
      assert.ok(Math.abs(delta) <= 5);
      assert.equal(dialIndex(position + delta, 10), target);
    }
  }
});
