import { test } from "node:test";
import assert from "node:assert/strict";
import { paperPull } from "../src/lib/receipt.ts";

test("a short tug curls the edge, and a long downward pull arms the tear", () => {
  for (const width of [282, 345, 513, 590]) {
    const short = paperPull(0, 24, width, 0);
    const long = paperPull(0, 105, width, 0);
    assert.ok(short.curl > 0 && short.feed > 0);
    assert.ok(!short.ready && long.ready);
    assert.ok(long.feed > short.feed && long.feed < 10);
    assert.equal(paperPull(0, -140, width, 0).ready, false);
    assert.equal(paperPull(200, 0, width, 0).ready, false);
    assert.equal(paperPull(0, 20, width, 0).ready, false);
  }
});

test("the same tug follows the tilted case and bends toward the user's hand", () => {
  const angle = Math.PI / 36;
  const pull = (x, y) =>
    paperPull(
      x * Math.cos(angle) - y * Math.sin(angle),
      y * Math.cos(angle) + x * Math.sin(angle),
      500,
      angle,
    );
  const right = pull(55, 90);
  const left = pull(-55, 90);
  assert.ok(left.shear < 0 && right.shear > 0);
  assert.ok(Math.abs(left.shear + right.shear) < 1e-8);
  assert.equal(left.ready, right.ready);
  assert.ok(Math.abs(pull(0, 60).shear) < 1e-8);
  assert.ok(!pull(500, 65).ready);
  assert.ok(pull(-500, 95).ready);
});

test("large and small displays have reachable, bounded tear distances", () => {
  assert.ok(!paperPull(0, 40, 180, 0).ready);
  assert.ok(paperPull(0, 95, 900, 0).ready);
  const edge = paperPull(1200, 900, 280, 0);
  assert.ok(edge.feed <= 10 && edge.shear <= 12 && edge.curl <= 34);
});
