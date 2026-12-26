import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, MeshStandardMaterial, Vector3 } from "three";
import { batch, cable, hardware } from "../src/lib/monitor/geometry.mjs";
import { flex, cablePath } from "../src/lib/monitor/flex.mjs";

function setup() {
  const mesh = cable(new Group(), new MeshStandardMaterial(), cablePath, 0.087);
  const wire = flex(mesh);
  const rest = wire.centers.map((p) => p.clone());
  return { wire, rest, geometry: mesh.geometry };
}
function pins(wire, rest) {
  assert.deepEqual(wire.centers[0], rest[0]);
  assert.deepEqual(wire.centers.at(-1), rest.at(-1));
}
test("both sockets stay anchored through long diagonal pulls and release", () => {
  const { wire, rest, geometry } = setup();
  const attr = geometry.attributes.position;
  for (const direction of [
    [2, 1, -1],
    [-2, -1, 2],
    [0, 1, 0.2],
  ]) {
    for (const grip of [0.1, 0.5, 0.88]) {
      wire.begin(grip);
      wire.pull(new Vector3(...direction));
      for (let i = 0; i < 40; i++) {
        wire.advance(1 / 30);
        pins(wire, rest);
        assert.ok(
          wire.centers.every((point, j) => point.distanceTo(rest[j]) < 0.881),
        );
      }
      wire.end();
      for (let i = 0; i < 45; i++) wire.advance(1 / 30);
      assert.strictEqual(attr, geometry.attributes.position);
      assert.ok(attr.array.every(Number.isFinite));
      assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
      assert.ok(geometry.attributes.uv);
    }
  }
});
test("a tap overshoots and settles exactly back to the molded curve", () => {
  const { wire, rest } = setup();
  wire.kick();
  wire.advance(0.1);
  assert.ok(wire.centers[13].x - rest[13].x > 0.22);
  for (let i = 0; i < 3; i++) wire.advance(0.1);
  assert.ok(wire.centers[13].x - rest[13].x < -0.06);
  assert.ok(wire.samples.some((x) => x > 0) && wire.samples.some((x) => x < 0));
  for (let i = 0; i < 50; i++) wire.advance(0.1);
  assert.equal(wire.moving, false);
  assert.deepEqual(wire.centers, rest);
  assert.ok(wire.samples.every((x) => x === 0));
});
test("the solver gives the same trace at 30, 60 and 120 fps", () => {
  const traces = [30, 60, 120].map((fps) => {
    const { wire } = setup();
    wire.kick();
    for (let i = 0; i < fps; i++) wire.advance(1 / fps);
    return wire.samples;
  });
  assert.deepEqual(traces[0], traces[1]);
  assert.deepEqual(traces[1], traces[2]);
});
test("a quick flick between frames is preserved, and pause can settle the cable", () => {
  const { wire, rest } = setup();
  wire.begin(0.5);
  wire.pull(new Vector3(0.55, 0, -0.2));
  wire.end();
  wire.advance(1 / 60);
  assert.ok(wire.level > 0.05);
  pins(wire, rest);
  wire.settle();
  assert.deepEqual(wire.centers, rest);
  assert.equal(wire.held, false);
  assert.equal(wire.moving, false);
});

test("batched parts retain separate transforms and exclude movable hardware", () => {
  const root = new Group();
  const { box, cyl } = hardware();
  const material = new MeshStandardMaterial();
  const make = (x) => box(root, material, 1, 2, 1, 0.1, x, 0, 0);
  const left = make(-3);
  const right = make(3);
  const button = make(0);
  cyl(root, material, 0.2, 1, 0, 0, 0);
  assert.notEqual(
    left.geometry.attributes.position.array,
    right.geometry.attributes.position.array,
  );

  batch(root, [button]);
  assert.equal(root.children.length, 2);
  const housing = root.children.find((o) => o !== button);
  housing.geometry.computeBoundingBox();
  const { min, max } = housing.geometry.boundingBox;
  assert.equal(min.x, -3.5);
  assert.equal(max.x, 3.5);
  assert.ok(housing.geometry.index);
  assert.ok(housing.geometry.attributes.normal.array.every(Number.isFinite));

  for (const part of [button, make(5)]) {
    part.geometry.computeBoundingBox();
    assert.equal(part.geometry.boundingBox.min.x, -0.5);
    assert.equal(part.geometry.boundingBox.max.x, 0.5);
  }
});
