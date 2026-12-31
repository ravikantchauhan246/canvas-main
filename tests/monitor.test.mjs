import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { Group, MeshStandardMaterial, Vector3 } from "three";
import { batch, cable, hardware } from "../src/lib/monitor/geometry.mjs";
import { flex, cablePath } from "../src/lib/monitor/flex.mjs";
import { roomLighting } from "../src/lib/monitor/scene.mjs";
import { nearWire } from "../src/lib/monitor/host.mjs";
import { consoleApps } from "../src/lib/monitor/apps.mjs";

test("monitor lighting loads all six prefiltered faces without a WebGL bake", () => {
  const room = readFileSync(
    new URL("../public/monitor/room-v1.bin", import.meta.url),
  );
  const lighting = roomLighting(
    null,
    room.buffer.slice(room.byteOffset, room.byteOffset + room.byteLength),
  );
  const { texture } = lighting;
  assert.equal(texture.isPMREMTexture, true);
  assert.equal(texture.image.length, 6);
  for (const face of texture.image) {
    assert.deepEqual(
      face.mipmaps.map((level) => level.width),
      [256, 128, 64, 32, 16, 8],
    );
    for (const { width, data } of face.mipmaps.slice(2)) {
      assert.equal(data.length, width * width * 4);
      assert.ok(data.some((value, i) => i % 4 === 0 && value > 0));
      for (let i = 0; i < data.length; i += 4) {
        assert.ok(data[i] < 0x7c00);
        assert.equal(data[i], data[i + 1]);
        assert.equal(data[i], data[i + 2]);
        assert.equal(data[i + 3], 0x3c00);
      }
    }
  }
  lighting.dispose();
});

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

test("touch scrolling is intercepted only around the projected cable", () => {
  const points = new Float32Array([0, 0, 0, 0, 0.75, 0.5, 1, 1, 1, 1]);
  const rect = { left: 10, top: 50, width: 360, height: 320 };
  assert.equal(nearWire(undefined, rect, 280, 210), false);
  assert.equal(nearWire(points, rect, 280, 228), true);
  assert.equal(nearWire(points, rect, 280, 230), false);
  assert.equal(nearWire(points, rect, 120, 210), false);
  // The same points follow the canvas when moved or resized.
  assert.equal(nearWire(points, { ...rect, width: 800 }, 610, 210), true);
});

test("terminal input, command history and focus work without a DOM in the scene", () => {
  const announcements = [],
    edits = [];
  let focused = false;
  const apps = consoleApps(
    {},
    {
      cards: [["Ravikant"], ["Company", "Developer"], ["Stack", "Apex"]],
      announce: (message) => announcements.push(message),
      setText: (text) => edits.push(text),
      focusInput: () => {
        focused = true;
      },
      leaveInput: () => {
        focused = false;
      },
      draw() {},
      mode() {},
      sound() {},
    isPaused: () => false,
    },
  );
  apps.open("terminal");
  assert.equal(focused, true);
  for (const text of ["skills", "work"]) {
    apps.edit(text);
    apps.inputKey("Enter");
  }
  assert.deepEqual(announcements, ["> skills, Apex", "> work, Developer"]);
  assert.deepEqual(edits, []);
  apps.inputKey("ArrowUp");
  apps.inputKey("ArrowUp");
  assert.deepEqual(edits, ["work", "skills"]);
  apps.activate("enter");
  assert.equal(edits.at(-1), "");
  assert.equal(announcements.at(-1), "> skills, Apex");
  apps.inputKey("Escape");
  assert.equal(focused, false);
  assert.equal(apps.ss.mode, "menu");
});
