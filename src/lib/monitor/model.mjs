import * as T from "three";
import {
  group,
  mesh,
  hardware,
  cable,
  sticker,
  loft,
  curvedScreen,
  mat,
  batch,
  pi,
} from "./geometry.mjs";
import { cablePath } from "./flex.mjs";
import { crt } from "./display.mjs";
export function terminal(mobile) {
  const { box, cyl } = hardware();
  const root = new T.Group();
  root.name = "RC-01 Developer Terminal";
  const h = group(root, "Display assembly", 0, 3.26, 0);
  h.rotation.x = -0.018;
  const ivory = mat("Ceramic ivory", 0xe8e5db, 0.38, 0.09),
    warm = mat("Champagne polymer", 0xc4bfb6, 0.46, 0.12);
  const orange = mat("Vermilion enamel", 0xff5811, 0.32, 0.26),
    cableOrange = mat("Orange silicone", 0xff500d, 0.43, 0.04);
  const black = mat("Vent cavity", 0x090a0a, 0.76, 0.025),
    rubber = mat("Rubber gasket", 0x17191a, 0.61, 0.05);
  const body = mat("Graphite", 0x45494b, 0.43, 0.46),
    titanium = mat("Machined alloy", 0x93928b, 0.34, 0.7);
  const steel = mat("Dark gunmetal", 0x565857, 0.32, 0.67),
    grill = mat("Cooling fins", 0x282a2a, 0.37, 0.3);
  const lamp = (name, color) => {
    const m = mat(name, color, 0.24, 0);
    m.emissive = new T.Color(color);
    m.emissiveIntensity = 1.7;
    return m;
  };
  const led = lamp("Power light", 0x68ffbe),
    amber = lamp("Activity", 0xff5c09),
    bar = lamp("Amber light strip", 0xff6411);
  function bolt(p, x, y, z, r = 0.044) {
    cyl(p, rubber, r * 1.25, 0.009, x, y, z, 20);
    cyl(p, steel, r, 0.012, x, y, z + 0.005, 20);
    cyl(p, black, r * 0.52, 0.013, x, y, z + 0.006, 6);
  }
  // Raked upper case, with the deeper tube housing tucked behind the front band.
  loft(h, body, [
    [-2.07, 0.05, 0.05, 0.02],
    [-2.07, 2.62, 2.32, 0.23],
    [-2.065, 2.72, 2.42, 0.275],
    [-2.03, 2.84, 2.54, 0.31],
    [-1.95, 2.95, 2.64, 0.34],
    [-1.85, 3, 2.7, 0.36],
    [-1.06, 3.32, 2.98, 0.39, 0, 0.8],
    [-0.93, 3.48, 3.06, 0.39, 0, 0.54],
    [-0.91, 3.49, 3.09, 0.39, 0, 0.58],
  ]);
  loft(h, rubber, [
    [-1.08, 3.28, 2.87, 0.27],
    [-0.86, 3.82, 3.25, 0.38],
  ]);
  loft(h, warm, [
    [-0.99, 3.46, 3.02, 0.35, 0, 0.54],
    [-0.88, 3.9, 3.3, 0.42, 0, 0.77],
    [-0.68, 4.45, 3.69, 0.48],
    [-0.57, 4.61, 3.81, 0.49],
    [-0.46, 4.65, 3.85, 0.5],
    [0.54, 4.65, 3.85, 0.5],
    [0.6, 4.63, 3.83, 0.48, 0, 0.73],
    [0.63, 4.54, 3.74, 0.46, 0, 0.54],
  ]);
  loft(h, rubber, [
    [0.57, 4.54, 3.74, 0.47],
    [0.68, 4.55, 3.75, 0.47],
  ]);
  loft(h, orange, [
    [0.63, 4.61, 3.81, 0.48],
    [0.657, 4.61, 3.81, 0.48],
  ]);
  // Deep front face, soft rolled edge and the recessed reveal around the glass.
  loft(h, ivory, [
    [0.685, 4.55, 3.75, 0.45, 0, 0.62],
    [0.7, 4.65, 3.85, 0.47],
    [0.735, 4.72, 3.92, 0.5],
    [0.795, 4.74, 3.94, 0.51],
    [1.23, 4.74, 3.94, 0.51],
    [1.31, 4.72, 3.92, 0.5],
    [1.39, 4.67, 3.87, 0.49],
    [1.45, 4.57, 3.77, 0.46],
    [1.48, 4.45, 3.65, 0.44],
    [1.49, 4.37, 3.57, 0.41],
    [1.49, 4.3, 3.21, 0.397, 0.146],
    [1.486, 4.25, 3.16, 0.382, 0.154],
    [1.47, 4.2, 3.11, 0.37, 0.16],
    [1.434, 4.16, 3.07, 0.358, 0.16, 0.86],
    [1.368, 4.12, 3.03, 0.343, 0.16, 0.54],
    [1.332, 4.09, 3, 0.34, 0.16, 0.18],
  ]);
  loft(h, grill, [
    [1.323, 4.13, 3.05, 0.34, 0.16, 0.31],
    [1.355, 4.1, 3.015, 0.34, 0.16, 0.55],
    [1.366, 4.05, 2.965, 0.346, 0.16],
    [1.364, 3.975, 2.88, 0.347, 0.16],
    [1.35, 3.93, 2.84, 0.35, 0.16, 0.84],
    [1.258, 3.81, 2.72, 0.35, 0.16, 0.6],
    [1.21, 3.78, 2.7, 0.35, 0.16, 0.32],
    [1.125, 3.77, 2.69, 0.34, 0.16, 0.28],
  ]);
  loft(h, black, [
    [1.11, 3.81, 2.72, 0.36, 0.16],
    [1.2, 3.8, 2.72, 0.36, 0.16],
    [1.22, 3.73, 2.66, 0.34, 0.16],
    [1.1, 3.68, 2.59, 0.35, 0.16],
    [1.09, 0.05, 0.05, 0.02, 0.16],
  ]);
  const { panel, paint } = crt(mobile ? 0.75 : 1);
  // The glow along the inner rim is independent of the rotating casing.
  const rimLight = h.children.find((e) => e.material?.name === "Cooling fins");
  rimLight.material.emissive.setHex(0x124038);
  rimLight.material.emissiveIntensity = 0.28;
  const display = new T.MeshBasicMaterial({ map: panel });
  display.name = "Phosphor display";
  display.toneMapped = false;
  const screen = curvedScreen(
    h,
    display,
    1.355,
    3.85,
    2.795,
    0.371,
    0.105,
    0.16,
  );
  screen.castShadow = false;
  screen.receiveShadow = false;
  // Front-panel branding, perforations and power controls.
  const badge = sticker(h, "logo", 1.04, 0.305, -1.418, -1.593, 1.493);
  for (let j = 0; j < 13; j++) {
    const x = -0.58 + 0.066 * j;
    box(h, warm, 0.042, 0.206, 0.018, 0.009, x, -1.59, 1.491);
    box(h, rubber, 0.036, 0.188, 0.017, 0.008, x, -1.587, 1.494);
  }
  box(h, rubber, 0.33, 0.075, 0.023, 0.011, 0.623, -1.59, 1.495);
  box(h, led, 0.26, 0.036, 0.026, 0.012, 0.623, -1.59, 1.5);
  const adjusters = [];
  for (let i = 0; i < 2; i++) {
    const x = 1.008 + i * 0.24;
    cyl(h, black, 0.102, 0.025, x, -1.593, 1.497);
    const key = group(h, i ? "Brightness up" : "Brightness down");
    cyl(key, steel, 0.084, 0.05, x, -1.593, 1.511);
    adjusters.push(key);
    box(key, ivory, 0.081, 0.014, 0.004, 0, x, -1.59, 1.538);
    if (i) box(key, ivory, 0.014, 0.081, 0.004, 0, x, -1.59, 1.538);
  }
  box(h, rubber, 0.505, 0.296, 0.052, 0.026, 1.705, -1.59, 1.493);
  const power = box(
    h,
    orange,
    0.431,
    0.228,
    0.105,
    0.046,
    1.705,
    -1.59,
    1.53,
    4,
  );
  power.name = "Power key";
  const sign = sticker(h, "power", 0.474, 0.138, 1.705, -1.59, 1.585);
  // Top cooling slots, mechanical service clamps, inspection tag.
  const top = group(h, "Top", 0, 1.925, 0);
  top.rotation.x = -pi / 2;
  for (let j = 0; j < 23; j++) {
    const x = (j - 11) * 0.109;
    box(top, ivory, 0.075, 0.649, 0.011, 0.005, x, -0.076, 0);
    box(top, rubber, 0.062, 0.62, 0.012, 0.006, x, -0.07, 0.004);
  }
  for (const k of [-1, 1]) {
    const x = k * 1.57;
    box(top, rubber, 0.259, 0.58, 0.065, 0.028, x, -0.64, 0.014);
    box(top, steel, 0.216, 0.41, 0.077, 0.028, x, -0.58, 0.056);
    box(top, orange, 0.176, 0.25, 0.068, 0.023, x, -0.618, 0.087);
    for (let i = 0; i < 3; i++)
      box(top, rubber, 0.13, 0.016, 0.009, 0.003, x, -0.68 + i * 0.055, 0.124);
    bolt(top, x, 0.33, 0.006);
  }
  sticker(top, "stripes", 0.65, 0.19, -1.475, -1.014, 0.049);
  // Recessed service bay and side cooling fins.
  for (const k of [-1, 1]) {
    const side = group(
      h,
      k > 0 ? "Right I/O" : "Left I/O",
      k * 2.325,
      0,
      0,
      (k * pi) / 2,
    );
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.122 * k;
      box(side, steel, 0.083, 1.173, 0.014, 0.007, x, 0.696, 0.002);
      box(side, black, 0.073, 1.15, 0.021, 0.01, x, 0.702, 0.004);
      box(side, grill, 0.032, 1.117, 0.023, 0.01, x - 0.013, 0.705, 0.008);
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) bolt(side, 0.415 * a, b * 1.375, 0.005, 0.041);
    box(side, body, 0.894, 1.26, 0.061, 0.03, 0, -0.66, 0.01);
    box(side, rubber, 0.82, 1.185, 0.045, 0.019, 0, -0.66, 0.024);
    sticker(side, "id", 0.745, 0.217, 0, -0.225, 0.05);
    for (let i = 0; i < 4; i++)
      box(side, grill, 0.58, 0.043, 0.04, 0.013, 0, -0.473 - i * 0.097, 0.052);
    box(side, orange, 0.88, 0.16, 0.028, 0.012, 0, -1.164, 0.048);
    sticker(side, "stripes", 0.516, 0.139, 0.12 * k, -1.164, 0.065);
    for (const a of [-1, 1]) bolt(side, 0.33 * a, -0.951, 0.05, 0.034);
    const cheek = group(h, "Cheek", 2.37 * k, 0, 1.016, (k * pi) / 2);
    box(cheek, orange, 0.26, 0.513, 0.046, 0.02, 0, 0.865, 0.001);
    box(cheek, black, 0.147, 0.413, 0.048, 0.019, 0, 0.865, 0.006);
    for (let i = 0; i < 3; i++)
      box(
        cheek,
        i === 2 ? amber : bar,
        0.091,
        0.083,
        0.036,
        0.014,
        0,
        0.75 + i * 0.118,
        0.029,
      );
    for (let i = 0; i < 3; i++)
      box(
        cheek,
        body,
        0.237,
        0.044,
        0.012,
        0.006,
        0,
        -1.067 + i * 0.088,
        0.001,
      );
    // Tapered rear heat sink.
    const fins = group(h, "Fins", k * 1.598, 0, -1.43, k * 1.769);
    for (let i = 0; i < 9; i++) {
      box(fins, black, 0.055, 1.83, 0.023, 0.011, (i - 4) * 0.082, 0.04, 0.013);
      box(
        fins,
        steel,
        0.01,
        1.83,
        0.028,
        0.004,
        (i - 4) * 0.082 + 0.026,
        0.04,
        0.015,
      );
    }
  }
  // Orange strain-relieved external service jumper on the right.
  const jack = (x, y, z) => {
    const socket = group(h, "Bayonet connector", x, y, z, pi / 2);
    cyl(socket, black, 0.193, 0.127, 0, 0, 0.01, 8);
    cyl(socket, titanium, 0.151, 0.092, 0, 0, 0.105, 12);
    cyl(socket, rubber, 0.123, 0.19, 0, 0, 0.213, 24);
    for (let i = 0; i < 3; i++)
      cyl(
        socket,
        i === 0 ? orange : grill,
        0.136,
        0.023,
        0,
        0,
        0.156 + i * 0.054,
      );
  };
  jack(2.36, -0.935, -0.009);
  jack(1.565, 0.895, -1.59);
  const wire = cable(h, cableOrange, cablePath, 0.087);
  // Back panel, exhaust fan, chassis serial and data ports.
  const rear = group(h, "Rear service cover", 0, 0, -2.066, pi);
  box(rear, black, 2.47, 2.036, 0.066, 0.03, 0, 0, 0.003);
  box(rear, grill, 2.404, 1.962, 0.073, 0.035, 0, 0, 0.022);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) bolt(rear, a * 1.097, b * 0.873, 0.064);
  cyl(rear, rubber, 0.61, 0.025, -0.422, 0.23, 0.062);
  cyl(rear, black, 0.558, 0.043, -0.422, 0.23, 0.067);
  const rotor = group(rear, "Cooling fan", -0.422, 0.23, 0.094);
  for (let i = 0; i < 8; i++) {
    const a = i * pi * 0.25;
    const blade = box(
      rotor,
      steel,
      0.125,
      0.377,
      0.023,
      0.011,
      Math.sin(a) * 0.31,
      Math.cos(a) * 0.31,
      0,
    );
    blade.rotation.z = -a - 0.45;
  }
  for (let i = 0; i < 5; i++)
    mesh(
      rear,
      new T.TorusGeometry(0.23 + i * 0.081, 0.014, 6, 48),
      steel,
      -0.422,
      0.23,
      0.124,
    );
  for (const a of [-1, 1])
    box(
      rear,
      steel,
      0.033,
      1.12,
      0.031,
      0.014,
      -0.422,
      0.23,
      0.122,
    ).rotation.z = a * 0.8;
  cyl(rear, steel, 0.147, 0.108, -0.422, 0.23, 0.104);
  cyl(rear, orange, 0.106, 0.112, -0.422, 0.23, 0.108);
  sticker(rear, "caution", 0.873, 0.254, 0.639, 0.571, 0.062);
  box(rear, ivory, 0.88, 0.273, 0.018, 0.007, 0.639, 0.148, 0.066);
  sticker(rear, "barcode", 0.793, 0.228, 0.639, 0.148, 0.079);
  sticker(rear, "port", 0.647, 0.181, 0.643, -0.243, 0.064);
  box(rear, black, 2.036, 0.336, 0.056, 0.026, 0, -0.617, 0.069);
  for (let i = 0; i < 3; i++) {
    const x = i * 0.362 - 0.745;
    box(rear, titanium, 0.294, 0.151, 0.046, 0.016, x, -0.617, 0.112);
    box(rear, black, 0.245, 0.115, 0.045, 0.008, x, -0.617, 0.12);
    box(
      rear,
      i === 1 ? orange : body,
      0.215,
      0.03,
      0.023,
      0.007,
      x,
      -0.644,
      0.137,
    );
  }
  for (let i = 0; i < 3; i++) {
    cyl(rear, titanium, 0.094, 0.083, 0.34 + i * 0.228, -0.617, 0.103);
    cyl(rear, black, 0.068, 0.086, 0.34 + i * 0.228, -0.617, 0.109);
  }
  // Weighted pedestal and articulated neck.
  const base = group(root, "Swivel base", 0, 0, 0.05);
  const plate = (m, rows) => {
    const o = loft(base, m, rows);
    o.rotation.x = -pi / 2;
    return o;
  };
  plate(rubber, [
    [0.012, 0.05, 0.05, 0.02],
    [0.012, 3.19, 2.34, 0.33],
    [0.039, 3.32, 2.45, 0.375],
    [0.137, 3.32, 2.45, 0.375],
    [0.143, 0.05, 0.05, 0.02],
  ]);
  plate(body, [
    [0.117, 3.34, 2.46, 0.37],
    [0.138, 3.43, 2.54, 0.39],
    [0.229, 3.44, 2.56, 0.4],
    [0.24, 0.05, 0.05, 0.02],
  ]);
  plate(ivory, [
    [0.228, 3.44, 2.54, 0.4],
    [0.241, 3.48, 2.58, 0.405],
    [0.278, 3.48, 2.58, 0.4],
    [0.316, 3.44, 2.54, 0.39],
    [0.448, 3.08, 2.18, 0.348],
    [0.468, 2.96, 2.06, 0.322],
    [0.468, 0.03, 0.03, 0.01],
  ]);
  box(base, rubber, 1.78, 0.089, 0.046, 0.02, 0, 0.18, 1.273);
  box(base, bar, 1.605, 0.032, 0.038, 0.016, 0, 0.18, 1.286);
  for (const k of [-1, 1])
    for (let j = 0; j < 3; j++)
      box(
        base,
        black,
        0.032,
        0.054,
        0.024,
        0.009,
        k * (1.1 + j * 0.074),
        0.18,
        1.277,
      );
  const mount = group(base, "Bearing", 0, 0, -0.11);
  function bearing(m, r, d, y) {
    const a = cyl(mount, m, r, d, 0, y, 0, 64);
    a.rotation.x = 0;
  }
  bearing(rubber, 0.954, 0.054, 0.487);
  bearing(steel, 0.872, 0.09, 0.537);
  bearing(orange, 0.82, 0.033, 0.594);
  bearing(grill, 0.81, 0.067, 0.638);
  box(mount, body, 1.37, 0.79, 1.04, 0.132, 0, 1.001, 0);
  box(mount, black, 1.49, 0.234, 1.21, 0.113, 0, 1.31, 0);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const shaft = cyl(
        mount,
        [rubber, titanium, orange][i],
        [0.29, 0.216, 0.105][i],
        0.12 + i * 0.068,
        k * (0.692 + 0.023 * i),
        1.064,
        0,
      );
      shaft.rotation.y = pi / 2;
    }
  }
  for (let i = 0; i < 7; i++)
    box(mount, grill, 0.083, 0.415, 0.03, 0.015, (i - 3) * 0.153, 0.905, 0.526);
  batch(rotor, []);
  batch(h, [
    screen,
    power,
    wire,
    ...rotor.children,
    ...adjusters.flatMap((g) => g.children),
  ]);
  batch(base, []);
  // Keep UVs on the wire so ray hits identify the grabbed portion.
  root.traverse((o) => {
    if (o.isMesh && o !== wire && !o.material.map)
      o.geometry.deleteAttribute("uv");
  });
  return {
    root,
    h,
    wire,
    badge,
    rotor,
    screen,
    power,
    sign,
    paint,
    led,
    bar,
    amber,
    rimLight,
    adjusters,
  };
}
