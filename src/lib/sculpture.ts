import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { gsap } from "gsap";

// Closed, arc-length sampled center lines. Transport a rounded rectangular
// profile along each one, then twist its frame to expose the broad faces.
function point(u: number, design: number) {
  const t = Math.PI * 2 * u;
  const { cos, sin } = Math;
  if (design === 1)
    return new Vector3(2.45 * cos(t), 1.38 * sin(2 * t), sin(t));
  if (design === 2)
    return new Vector3(2 * cos(t), 2 * sin(t), 0.85 * sin(3 * t));
  return new Vector3(
    sin(t) + 2 * sin(2 * t),
    cos(t) - 2 * cos(2 * t),
    -1.15 * sin(3 * t),
  );
}

function sweep(design: number) {
  const curve = new CatmullRomCurve3(
    Array.from({ length: 120 }, (_, i) => point(i / 120, design)),
    true,
  );
  curve.arcLengthDivisions = 1000;
  const steps = 420,
    sides = 64;
  const { normals, binormals } = curve.computeFrenetFrames(steps, true);
  const centers = curve.getSpacedPoints(steps);
  const vertices: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    shade: number[] = [];
  const profile = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.59);
  const width = [0.82, 1.02, 1.15][design];
  const depth = [0.57, 0.5, 0.51][design];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const twist =
      (design === 0 ? 3 : design === 1 ? 2 : 1) * t * Math.PI * 2 + 0.5;
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * Math.PI * 2;
      const x = width * profile(Math.cos(angle)),
        y = depth * profile(Math.sin(angle));
      const p = centers[i]
        .clone()
        .addScaledVector(normals[i], x * Math.cos(twist) - y * Math.sin(twist))
        .addScaledVector(
          binormals[i],
          x * Math.sin(twist) + y * Math.cos(twist),
        );
      vertices.push(p.x, p.y, p.z);
      uv.push(t, j / sides);
      // Bake proximity shadows from nearby strands, excluding the local arc.
      let occlusion = 0;
      for (let k = 0; k < steps; k += 7) {
        const d = Math.abs(i - k);
        if (Math.min(d, steps - d) < steps * 0.115) continue;
        occlusion += Math.exp(-0.85 * p.distanceToSquared(centers[k]));
      }
      shade.push(Math.exp(-0.95 * occlusion));
      if (i < steps) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        faces.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(faces);
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setAttribute("shade", new Float32BufferAttribute(shade, 1));
  geometry.computeVertexNormals();
  // Weld the lighting across the uv seam.
  const n = geometry.getAttribute("normal");
  for (let j = 0; j < sides; j++) {
    const end = steps * sides + j;
    const normal = new Vector3()
      .fromBufferAttribute(n, j)
      .add(new Vector3().fromBufferAttribute(n, end))
      .normalize();
    n.setXYZ(j, normal.x, normal.y, normal.z);
    n.setXYZ(end, normal.x, normal.y, normal.z);
  }
  geometry.rotateZ([-0.18, 0.47, -0.22][design]);
  geometry.rotateX([0.3, -0.25, -0.65][design]);
  geometry.center();
  return geometry;
}

// Studio reflections and antialiased fluting in a single draw call.
const vertexShader = `
  attribute float shade;
  varying float ao;
  varying vec3 vNormal, vPos;
  varying float path;
  void main() {
    ao = shade;
    vNormal = normalMatrix * normal;
    vPos = (modelViewMatrix * vec4(position, 1.)).xyz;
    path = uv.x;
    gl_Position = projectionMatrix * vec4(vPos, 1.);
  }
`;

const fragmentShader = `
  varying float ao, path;
  varying vec3 vNormal, vPos;
  uniform float count;
  float gloss(float d, float sharpness) { return pow(max(0., d), sharpness); }
  void main() {
    vec3 n = normalize(vNormal);
    vec3 dx = dFdx(vPos), dy = dFdy(vPos);
    vec3 tangent = normalize(cross(dy, n) * dFdx(path) + cross(n, dx) * dFdy(path));
    float rib = path * count;
    float clarity = 1. - smoothstep(.23, .65, fwidth(rib));
    float wave = sin(rib * 6.28318);
    float bevel = pow(.5 + .5 * cos(rib * 6.28318), 4.);
    vec3 m = normalize(n + tangent * wave * (.1 + .55 * bevel) * clarity);
    vec3 r = reflect(vec3(0.,0.,-1.), m);
    float key = dot(m, normalize(vec3(-.45,.85,.46)));
    float edge = pow(1. - max(n.z,0.), 3.);
    float top = smoothstep(-.7,1.,key);
    float bounce = gloss(dot(m, normalize(vec3(.4,-.8,.4))), 5.);
    vec3 ink = vec3(.24,.035,.052);
    vec3 copper = vec3(.99,.235,.055);
    vec3 col = mix(ink, copper, .12 + .88 * top);
    col += vec3(.36,.08,.025) * bounce;
    col += vec3(.12,.245,.04) * gloss(key,3.);
    float softbox = gloss(dot(r, normalize(vec3(-.55,.72,.22))), 9.);
    float strip = gloss(dot(r, normalize(vec3(.9,.4,-.25))), 16.);
    float gleam = gloss(1.-abs(r.y-.52), 24.) * smoothstep(-.7,.35,r.z);
    col += vec3(.76,.65,.54) * softbox + vec3(.84,.64,.46) * strip;
    col += vec3(.65,.48,.34) * gleam;
    col = mix(col, vec3(1.,.68,.39), .64*edge);
    col *= 1. - .52 * bevel * clarity;
    col += vec3(.82,.39,.18) * gloss(wave, 9.) * (.2+.8*top) * clarity;
    col *= .24 + .76*ao;
    gl_FragColor = vec4(col,1.);
  }
`;

export function mountScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 40);
  camera.position.z = 12;
  const scene = new Scene();
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { count: { value: 252 } },
  });
  const mesh = new Mesh(sweep(0), material);
  scene.add(mesh);

  const orientation = { x: 0, y: 0, z: 0 };
  let active = 0,
    elapsed = 0,
    running = false,
    inView = false;
  let frame = 0,
    last = 0;
  function draw() {
    mesh.rotation.set(
      orientation.x + 0.14 * Math.sin(elapsed * 0.46),
      orientation.y + 0.24 * Math.sin(elapsed * 0.34),
      orientation.z + 0.075 * Math.sin(elapsed * 0.3),
    );
    mesh.position.y = 0.065 * Math.sin(elapsed * 0.85);
    renderer.render(scene, camera);
  }
  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    if (now - last < 1000 / 30 - 1) return;
    elapsed += Math.min(now - last, 60) / 1000;
    last = now;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (inView && running && !document.hidden)
      frame = requestAnimationFrame(animate);
  }
  function resize() {
    const size = Math.min(
      1500,
      Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)),
    );
    renderer.setSize(size, size, false);
    draw();
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  const dimensions = new ResizeObserver(resize);
  observer.observe(canvas);
  dimensions.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  resize();

  return {
    update(index: number, play: boolean) {
      running = play;
      if (index !== active) {
        active = index;
        mesh.geometry.dispose();
        mesh.geometry = sweep(index);
        material.uniforms.count.value = [252, 164, 152][index];
        gsap.killTweensOf(orientation);
        Object.assign(orientation, { x: 0, y: 0, z: 0 });
        if (play)
          gsap.from(orientation, {
            y: -0.85,
            z: -0.38,
            duration: 0.95,
            ease: "power3.out",
            onUpdate: draw,
          });
      }
      if (!running) gsap.killTweensOf(orientation);
      draw();
      sync();
    },
    rotate(x: number, y: number) {
      gsap.killTweensOf(orientation);
      orientation.y += x * 0.01;
      orientation.x += y * 0.01;
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      gsap.killTweensOf(orientation);
      dimensions.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      mesh.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
