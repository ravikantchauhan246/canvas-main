import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { decal } from "./display.mjs";
export const pi = Math.PI,
  V = (x, y, z) => new T.Vector3(x, y, z);
export function group(parent, name, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
}
export function mat(name, color, roughness = 0.48, metalness = 0.1) {
  const m = new T.MeshStandardMaterial({ color, roughness, metalness });
  m.name = name;
  return m;
}
export function mesh(p, g, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(g, m);
  a.name = m.name;
  a.position.set(x, y, z);
  p.add(a);
  a.castShadow = !m.transparent;
  a.receiveShadow = true;
  return a;
}
// Compact a shape once, before positioning the many identical vents,
// screws and ribs. Templates are local to a single monitor build.
export function hardware() {
  const shapes = new Map();
  function shape(key, build) {
    if (!shapes.has(key)) {
      // These solid finishes don't use UVs. A plain BufferGeometry also
      // avoids re-running primitive constructors when cloning the template.
      const source = new T.BufferGeometry().copy(build());
      source.deleteAttribute("uv");
      const compact = mergeVertices(source, 1e-5);
      const indices = compact.index.array,
        triangles = [];
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2];
        if (a !== b && a !== c && b !== c) triangles.push(a, b, c);
      }
      compact.setIndex(triangles);
      shapes.set(key, compact);
    }
    return shapes.get(key).clone();
  }
  function box(p, m, w, h, d, r, x, y, z, seg = 1) {
    const geometry = shape(`box:${w},${h},${d},${r},${seg}`, () =>
      r
        ? new RoundedBoxGeometry(w, h, d, seg, Math.min(w, h, d, r * 2) / 2)
        : new T.BoxGeometry(w, h, d),
    );
    return mesh(p, geometry, m, x, y, z);
  }
  function cyl(p, m, r, d, x, y, z, n = 36) {
    const geometry = shape(
      `cylinder:${r},${d},${n}`,
      () => new T.CylinderGeometry(r, r, d, n),
    );
    const c = mesh(p, geometry, m, x, y, z);
    c.rotation.x = pi / 2;
    return c;
  }
  return { box, cyl };
}
export function cable(p, m, pts, r) {
  const curve = new T.CatmullRomCurve3(pts.map((u) => V(...u)));
  return mesh(p, new T.TubeGeometry(curve, 64, r, 14, false), m);
}
export function sticker(p, kind, w, h, x, y, z) {
  const m = new T.MeshStandardMaterial({
    map: decal(kind),
    transparent: true,
    depthWrite: false,
    roughness: 0.54,
  });
  m.name = kind + " marking";
  const el = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
  el.renderOrder = 2;
  return el;
}
// A single continuous casing, lofted through radiused rectangular cross-sections.
// z, width, height, corner radius, optional vertical offset, local occlusion
export function loft(p, m, rows) {
  const g = new T.BufferGeometry(),
    vp = [],
    idx = [],
    co = [],
    uv = [];
  const n = 12,
    N = (n + 1) * 4;
  rows.forEach(([z, w, h, r, y = 0, a = 1], i) => {
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      for (let k = 0; k <= n; k++) {
        const q = (quadrant * pi) / 2 + (k * pi) / (2 * n);
        const u =
          (quadrant === 0 || quadrant === 3 ? 1 : -1) * (w / 2 - r) +
          r * Math.cos(q);
        const v = (quadrant < 2 ? 1 : -1) * (h / 2 - r) + r * Math.sin(q);
        vp.push(u, v + y, z);
        co.push(a, a, a);
        uv.push(0.5 + u / w, 0.5 + v / h);
      }
    }
    if (i > 0)
      for (let j = 0; j < N; j++) {
        const a = (i - 1) * N + j,
          b = (i - 1) * N + ((j + 1) % N);
        idx.push(a, b, a + N, b, b + N, a + N);
      }
  });
  g.setAttribute("position", new T.Float32BufferAttribute(vp, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(co, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const paint = m.clone();
  paint.vertexColors = true;
  return mesh(p, g, paint);
}
export function curvedScreen(p, material, z, width, height, r, bow, cy) {
  const vp = [],
    uv = [],
    idx = [],
    nx = 68,
    ny = 60;
  for (let j = 0; j <= ny; j++) {
    const y = height * (j / ny - 0.5);
    const yr = Math.max(0, Math.abs(y) - height / 2 + r);
    const hw = width / 2 - r + Math.sqrt(Math.max(0, r * r - yr * yr));
    for (let i = 0; i <= nx; i++) {
      const x = hw * ((i / nx) * 2 - 1);
      const d = (x / width) ** 2 * 4 + (y / height) ** 2 * 4;
      vp.push(x, y + cy, z - bow * d);
      uv.push(0.5 + x / width, j / ny);
      const a = j * (nx + 1) + i,
        b = a + nx + 1;
      if (i < nx && j < ny) idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vp, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(p, g, material);
}
// Batch hardware sharing one finish, retaining moving parts and decals separately.
export function batch(root, exclude) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert(),
    sets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent || exclude.includes(o)) return;
    const arr = sets.get(o.material) || [];
    arr.push(o);
    sets.set(o.material, arr);
  });
  for (const [m, obs] of sets) {
    if (obs.length < 2) continue;
    const parts = obs.map((o) => {
      o.removeFromParent();
      if (!m.map) o.geometry.deleteAttribute("uv");
      return o.geometry.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    });
    mesh(root, mergeGeometries(parts), m);
    for (const geo of parts) geo.dispose();
  }
  function clean(obj) {
    for (const child of obj.children.slice()) {
      if (!child.isGroup) continue;
      clean(child);
      if (!child.children.length) child.removeFromParent();
    }
  }
  clean(root);
}
