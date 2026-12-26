import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { terminal } from "./model.mjs";
import { flex } from "./flex.mjs";
import { consoleApps } from "./apps.mjs";
import { audio } from "./audio.mjs";
import { texture } from "./display.mjs";

// The canvas and terminal input move together between the hero and the dialog.
// All simulation and WebGL state stays local to this instance.
export function mountMonitor(
  canvas,
  host,
  { cards, onChange, toggleTheme, help },
) {
  const mobile =
    matchMedia("(pointer: coarse)").matches || host.clientWidth < 480;
  let expanded = false,
    disposed = false,
    visible = false,
    frame = 0;
  const listeners = new AbortController();
  const { signal } = listeners;
  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 21;
  input.tabIndex = -1;
  input.autocomplete = "off";
  input.autocapitalize = "none";
  input.spellcheck = false;
  input.enterKeyHint = "go";
  input.setAttribute("autocorrect", "off");
  input.setAttribute("aria-label", "Type a terminal command");
  const report = document.createElement("span");
  report.className = "visually-hidden";
  report.setAttribute("role", "status");
  const player = audio();
  const sound = player.cue;
  let audible = false,
    hint = "";
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.05, 70);
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  canvas.tabIndex = 0;
  function listen(type, handler) {
    canvas.addEventListener(type, handler, { signal });
  }
  listen("blur", () => delete canvas.dataset.pointer);
  function focusCanvas() {
    canvas.dataset.pointer = "";
    canvas.focus({ preventScroll: true });
  }
  canvas.setAttribute(
    "aria-label",
    "RC-01 interactive computer. Tap the screen for apps or drag to rotate. Press ? for controls.",
  );
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const lighting = pmrem.fromScene(env, 0.05);
  scene.environment = lighting.texture;
  scene.environmentIntensity = 0.43;
  env.dispose();
  pmrem.dispose();
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 0.875;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  function light(hex, i, x, y, z) {
    const a = new T.DirectionalLight(hex, i);
    a.position.set(x, y, z);
    a.target.position.y = 2.4;
    scene.add(a, a.target);
    return a;
  }
  const key = light(0xfff8f0, 2.02, -4.5, 10, 6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    near: 0.05,
    far: 32,
    left: -4.7,
    right: 4.7,
    top: 4.5,
    bottom: -4.5,
  });
  const shadowResolution = mobile ? 768 : 1280;
  key.shadow.mapSize.set(shadowResolution, shadowResolution);
  key.shadow.normalBias = 0.009;
  key.shadow.bias = -0.00025;
  key.shadow.radius = 5;
  const fill = light(0xe1faff, 0.24, 6, 4, 4),
    rim = light(0xffe9ce, 1.37, 4, 5, -6);
  const hemi = new T.HemisphereLight(0xfff7ef, 0xffcfb6, 0.37);
  scene.add(hemi);
  const obj = terminal(mobile);
  const { root, h, led, bar, amber, paint, power, sign } = obj;
  scene.add(root);
  // Soft contact shadow under the pedestal and a broader bounce shadow.
  const stamp = texture(512, 512, (c) => {
    c.fillStyle = "#231006";
    c.filter = "blur(32px)";
    c.globalAlpha = 0.14;
    c.beginPath();
    c.ellipse(274, 244, 170, 130, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.31;
    c.filter = "blur(13px)";
    c.beginPath();
    c.roundRect(151, 172, 218, 161, 26);
    c.fill();
    c.globalAlpha = 0.54;
    c.filter = "blur(4px)";
    c.beginPath();
    c.roundRect(155, 180, 203, 151, 22);
    c.fill();
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(8.45, 8.45),
    new T.MeshBasicMaterial({
      transparent: true,
      map: stamp,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.z = 0.05;
  scene.add(shadow);
  const ao = texture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 46, 128, 128, 128);
    g.addColorStop(0, "rgba(42,30,25,.62)");
    g.addColorStop(0.47, "rgba(42,30,25,.18)");
    g.addColorStop(1, "rgba(42,30,25,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.78, 2.91),
    new T.MeshBasicMaterial({ transparent: true, map: ao, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, 0.47, -0.06);
  scene.add(contact);
  const glow = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    g.addColorStop(0, "#ffffffff");
    g.addColorStop(0.21, "#ffffff88");
    g.addColorStop(0.55, "#ffffff22");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function halo(parent, x, y, z, color, w, ht) {
    const spr = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity: 0.53,
        toneMapped: false,
      }),
    );
    spr.scale.set(w, ht, 1);
    spr.position.set(x, y, z);
    parent.add(spr);
    return spr;
  }
  const dot = halo(h, 0.62, -1.59, 1.537, 0x36ffb3, 0.58, 0.32);
  const slot = halo(scene, 0, 0.18, 1.38, 0xff530d, 2.28, 0.32);
  const embers = halo(h, 2.45, 0.865, 1.016, 0xff6409, 0.49, 0.73);
  // Use only the blurred contact shadow so the asset composites onto the website.
  const focus = new T.Vector3(0.175, 2.62, 0.06);
  const home = { yaw: 0.56, pitch: 0.286, zoom: 1, cx: 0.175, cy: 2.62 };
  const wire = flex(obj.wire);

  let tween = null,
    tint = 0,
    boost = false,
    fanRate = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const apps = consoleApps(wire, {
    input,
    focusCanvas,
    cards,
    report,
    mode: modeChanged,
    draw: () => {
      refreshScreen();
    },
    theme: toggleTheme,
    sound,
    pluck,
    play: () => pause(false),
    isPaused: () => paused,
    score: () => {
      if (!paused) wire.kick(1.5, 0.7, 0);
    },
  });
  let yaw = home.yaw,
    pitch = home.pitch,
    zoom = 1,
    turn = false,
    on = true,
    paused = reduced.matches,
    runningTime = 0;
  let energy = 1,
    brightness = 1,
    shadowDirty = true;
  let lastPaint = -10,
    time = performance.now(),
    last = 0,
    dirty = true,
    screenDirty = true;

  function invalidate() {
    dirty = true;
    if (!frame && visible && !document.hidden && !disposed) {
      // Idle time must not advance physics or the Debug game on wake.
      time = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }
  function refreshScreen() {
    screenDirty = true;
    invalidate();
  }
  function publish() {
    if (!disposed)
      onChange({
        mode: apps.ss.mode,
        paused,
        powered: on,
        spinning: turn,
        audible,
        hint,
      });
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Budget total pixels, so portrait dialogs can keep the CRT text sharp.
    const cap = mobile ? 760 : 1280;
    const ratio = Math.min(
      devicePixelRatio,
      mobile ? 1.75 : 2,
      cap / Math.sqrt(width * height),
    );
    // ResizeObserver also fires on mount. Reassigning the same dimensions
    // would clear the frame that just replaced the poster.
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      renderer.setSize(pixelWidth, pixelHeight, false);
    }
    invalidate();
  }
  function draw() {
    // Match the poster's screen and LEDs, but begin the sway at the home angle.
    const t = runningTime + 1.43;
    const sway =
      paused || apps.ss.mode !== "home" || wire.held || turn
        ? 0
        : Math.sin((runningTime * Math.PI) / 5) * 0.038;
    const a = yaw + sway;
    const distance = Math.max(7.32, 7.35 / camera.aspect) / (0.49866 * zoom);
    camera.position
      .set(
        Math.sin(a) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(a) * Math.cos(pitch),
      )
      .multiplyScalar(distance)
      .add(focus);
    camera.lookAt(focus);
    if (Math.abs(lastPaint - t) >= 1 / 24 || screenDirty) {
      paint(t, energy > 0, energy, apps, tint);
      screenDirty = false;
      lastPaint = t;
    }
    dot.visible = slot.visible = embers.visible = on;
    dot.material.opacity = 0.53 + 0.13 * Math.sin(t * 3);
    embers.material.opacity = 0.33 + 0.07 * Math.cos(t * 8);
    obj.rimLight.material.emissiveIntensity = on ? 0.28 : 0;
    bar.emissiveIntensity = on
      ? 1.72 + 0.32 * Math.sin(t * 3) + 2.2 * wire.level
      : 0;
    led.emissiveIntensity = on
      ? 1.2 + Math.sin(t * 3) * 0.48 + wire.level * 3
      : 0;
    amber.emissiveIntensity = on && Math.sin(t * 12) > 0.1 ? 2.2 : 0;
    if (shadowDirty) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    renderer.render(scene, camera);
    dirty = false;
  }
  function theme(dark) {
    scene.environmentIntensity = dark ? 0.24 : 0.43;
    key.intensity = dark ? 0.97 : 2.02;
    rim.intensity = dark ? 3.45 : 1.37;
    fill.intensity = dark ? 0.38 : 0.24;
    hemi.intensity = dark ? 0.12 : 0.37;
    shadow.material.color.setHex(dark ? 0x000000 : 0xffffff);
    invalidate();
  }
  function spin(v) {
    turn = v;
    if (v) tween = null;
    publish();
    invalidate();
  }
  function pause(v) {
    paused = v;
    publish();
    if (v) {
      spin(false);
      wire.settle();
    }
    refreshScreen();
  }
  function fly(view) {
    spin(false);
    const a =
      yaw +
      T.MathUtils.euclideanModulo(view.yaw - yaw + Math.PI, 2 * Math.PI) -
      Math.PI;
    tween = {
      from: [yaw, pitch, zoom, focus.x, focus.y],
      to: [a, view.pitch, view.zoom, view.cx, view.cy],
      at: 0,
    };
    if (paused || reduced.matches) moveView(1);
  }
  function moveView(dt) {
    if (!tween) return;
    const f = (tween.at = Math.min(1, tween.at + dt / 0.46));
    const r = f * f * (3 - 2 * f);
    [yaw, pitch, zoom, focus.x, focus.y] = tween.from.map((v, i) =>
      T.MathUtils.lerp(v, tween.to[i], r),
    );
    if (f === 1) tween = null;
    invalidate();
  }
  function modeChanged(mode) {
    const help = {
      home: "Tap the screen · Drag to turn",
      menu: "Choose an app · Esc for home",
      profile: "Browse with the arrows · Esc for apps",
      terminal: "Type a command or tap a shortcut",
      scope: "Pull the cable to see the signal",
      debug: "Tap the bug or press its number",
    };
    hint = on ? help[mode] : "Press the orange key to power on";
    fly(appPose(mode));
  }
  function appPose(mode) {
    if (mode === "home") return home;
    if (mode === "scope") return { ...home, yaw: 0.475 };
    return {
      yaw: 0.026,
      pitch: 0.043,
      zoom: expanded && camera.aspect < 0.8 ? 1.225 : 1.095,
      cx: 0.105,
      cy: 2.66,
    };
  }
  function powerSwitch() {
    on = !on;
    shadowDirty = true;
    if (paused) energy = Number(on);
    power.position.z = on ? 1.53 : 1.506;
    sign.position.z = on ? 1.585 : 1.561;
    for (const m of [led, amber, bar])
      m.color.setHex(on ? m.emissive.getHex() : 0x352b24);
    sound(on ? "power" : "off");
    if (!paused) wire.kick(on ? 2.3 : -1, 1, 0);
    if (apps.ss.mode !== "home") apps.open("home");
    hint = on
      ? "Tap the screen · Drag to turn"
      : "Press the orange key to power on";
    publish();
    refreshScreen();
  }
  function adjust(i) {
    if (!on) return;
    brightness = T.MathUtils.clamp(
      +(brightness + (i ? 0.2 : -0.2)).toFixed(2),
      0.4,
      1.8,
    );
    obj.screen.material.color.setScalar(brightness);
    apps.notify("Brightness " + Math.round(brightness * 100) + "%");
    sound("key");
    invalidate();
  }
  function palette() {
    if (!on) return;
    tint = (tint + 1) % 3;
    const col = [0x68ffbe, 0xffba4c, 0xca94ff][tint];
    led.color.setHex(col);
    led.emissive.setHex(col);
    dot.material.color.setHex(col);
    obj.rimLight.material.emissive.setHex([0x124038, 0x572c0d, 0x42265b][tint]);
    apps.notify(["Mint", "Amber", "Violet"][tint] + " phosphor");
    sound("key");
  }
  function fan() {
    if (!on) return;
    boost = !boost;
    invalidate();
    report.textContent = boost ? "Turbo fan on" : "Normal fan speed";
    hint = boost
      ? "Fan boost on · Tap fan to slow down"
      : "Normal fan speed · Tap fan for boost";
    publish();
    if (!paused) wire.kick(1.4, 1.1, 0);
    sound("key");
  }
  function nudge(at = 0.5) {
    wire.kick(9.6, 2.1, -3.2, at);
    apps.signal();
    sound("pluck");
    invalidate();
  }
  function pluck() {
    if (
      turn ||
      Math.cos(yaw) < 0.2 ||
      Math.sin(yaw) < 0.14 ||
      zoom > 1.12 ||
      pitch > 0.6
    )
      fly(home);
    nudge();
  }
  function toggleMenu() {
    if (!on) powerSwitch();
    apps.open(apps.ss.mode === "menu" ? "home" : "menu");
    focusCanvas();
    sound("key");
  }
  function toggleSpin() {
    if (turn) return spin(false);
    if (paused) pause(false);
    wire.kick(2.6, 0.1, -1.3);
    spin(true);
  }
  async function toggleAudio() {
    audible = await player.toggle();
    publish();
  }
  reduced.addEventListener("change", (e) => pause(e.matches), { signal });
  const drag = new Map();
  const ray = new T.Raycaster();
  const plane = new T.Plane(),
    initial = new T.Vector3(),
    origin = new T.Vector3(),
    world = new T.Vector3();
  let startPt,
    dist = 0,
    tap = null,
    grabbing = false,
    scrolling = false,
    moved = false;
  function separation() {
    const [a, b] = [...drag.values()];
    return a.distanceTo(b);
  }
  const vec = (e) => new T.Vector2(e.clientX, e.clientY);
  function limit() {
    pitch = T.MathUtils.clamp(pitch, -0.42, 1.47);
    zoom = T.MathUtils.clamp(zoom, 0.68, 2.05);
    invalidate();
  }
  function cast(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    return r;
  }
  function screenPoint(point, rect) {
    const p = point.project(camera);
    return new T.Vector2(
      rect.left + ((p.x + 1) * rect.width) / 2,
      rect.top + ((1 - p.y) * rect.height) / 2,
    );
  }
  function wirePoint(i) {
    return h.localToWorld(wire.centers[i].clone());
  }
  function pick(e) {
    const rect = cast(e);
    const hit = ray.intersectObject(root)[0];
    const o = hit?.object;
    if (o === obj.wire) return { key: "wire", t: hit.uv.x, pt: hit.point };
    if (!o || e.pointerType === "touch") {
      let best = null,
        threshold = e.pointerType === "touch" ? 19 : 9;
      for (let j = 2; j < wire.centers.length - 2; j++) {
        const pt = wirePoint(j);
        const d = screenPoint(pt.clone(), rect).distanceTo(vec(e));
        if (
          d < threshold &&
          (!hit || camera.position.distanceTo(pt) < hit.distance + 0.16)
        ) {
          best = { key: "wire", t: j / (wire.centers.length - 1), pt };
          threshold = d;
        }
      }
      if (best) return best;
    }
    if (!o) return {};
    const local = h.worldToLocal(hit.point.clone());
    if (
      o === power ||
      o === sign ||
      (local.z > 1.48 &&
        Math.abs(local.y + 1.59) < 0.155 &&
        Math.abs(local.x - 1.71) < 0.27)
    )
      return { key: "power" };
    if (!on) return {};
    if (o === obj.screen)
      return {
        key: "screen",
        action: apps.hit(hit.uv.x * 1024, (1 - hit.uv.y) * 720),
      };
    if (o === obj.badge) return { key: "badge" };
    if (local.z > 1.48 && Math.abs(local.y + 1.59) < 0.15) {
      if (Math.abs(local.x - 0.62) < 0.21) return { key: "tint" };
      if (Math.abs(local.x - 1.006) < 0.12) return { key: "minus" };
      if (Math.abs(local.x - 1.25) < 0.12) return { key: "plus" };
    }
    if (local.z < -2.11 && Math.hypot(local.x - 0.422, local.y - 0.23) < 0.63)
      return { key: "fan" };
    if (
      Math.abs(local.x) > 2.3 &&
      Math.abs(local.z - 1.016) < 0.2 &&
      Math.abs(local.y - 0.865) < 0.34
    )
      return { key: "tint" };
    if (
      local.y > 1.9 &&
      Math.abs(Math.abs(local.x) - 1.57) < 0.19 &&
      Math.abs(local.z - 0.63) < 0.36
    )
      return { key: "theme" };
    return {};
  }
  const tips = {
    power: "Power",
    minus: "Brightness down",
    plus: "Brightness up",
    badge: "Open profile",
    fan: "Switch fan speed",
    tint: "Change phosphor",
    theme: "Switch lighting",
  };
  function hover(e) {
    const hit = pick(e);
    canvas.style.cursor =
      hit.key === "wire"
        ? "grab"
        : hit.key && (hit.key !== "screen" || hit.action)
          ? "pointer"
          : "";
    canvas.title = tips[hit.key] || "";
    apps.highlight(hit.action || "");
  }
  function trigger(hit) {
    if (!hit) return;
    const action = {
      power: powerSwitch,
      minus: () => adjust(0),
      plus: () => adjust(1),
      tint: palette,
      badge: () => apps.open("profile"),
      screen: () => apps.activate(hit.action),
      fan,
      theme: toggleTheme,
    };
    action[hit.key]?.();
  }
  function release(cancel = false) {
    if (!grabbing) return;
    grabbing = false;
    wire.end();
    apps.signal();
    if (!cancel) {
      if (moved) sound("pluck", wire.level);
      else nudge(tap.t);
    }
    invalidate();
  }
  function turnBy(x, y) {
    yaw -= x * 0.009;
    pitch += y * 0.008;
    if (!paused && (x || y))
      wire.kick(
        T.MathUtils.clamp(x * 0.08, -3, 3),
        T.MathUtils.clamp(-y * 0.08, -2, 2),
        -x * 0.015,
      );
    limit();
  }
  // Let the browser handle vertical page swipes, except when a finger
  // starts directly on the wire. The enlarged view owns the entire gesture.
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (
        (grabbing || e.touches.length > 1 || tap?.action === "type") &&
        e.cancelable
      )
        e.preventDefault();
    },
    { passive: false, signal },
  );
  listen("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.pointerType !== "touch") focusCanvas();
    else canvas.dataset.pointer = "";
    canvas.setPointerCapture(e.pointerId);
    if (turn) spin(false);
    drag.set(e.pointerId, vec(e));
    scrolling = false;
    if (drag.size === 1) {
      startPt = vec(e);
      tap = pick(e);
      moved = false;
      if (tap.key === "wire") {
        tween = null;
        grabbing = true;
        canvas.style.cursor = "grabbing";
        plane.setFromNormalAndCoplanarPoint(
          camera.getWorldDirection(world),
          tap.pt,
        );
        ray.ray.intersectPlane(plane, origin);
        initial.copy(h.worldToLocal(origin));
        wire.begin(tap.t);
        apps.signal();
        invalidate();
      }
    } else {
      release(true);
      tap = null;
      dist = separation();
      moved = true;
      tween = null;
    }
  });
  listen("pointermove", (e) => {
    const prev = drag.get(e.pointerId);
    if (!prev) {
      if (e.pointerType === "mouse") hover(e);
      return;
    }
    const p = vec(e);
    drag.set(e.pointerId, p);
    if (!moved && p.distanceTo(startPt) > 5) {
      moved = true;
      // A native pan can deliver a large pointermove before pointercancel.
      // Don't tilt the monitor or kick the wire as the page starts scrolling.
      scrolling =
        e.pointerType === "touch" &&
        !expanded &&
        !grabbing &&
        Math.abs(p.y - startPt.y) >= Math.abs(p.x - startPt.x);
    }
    if (drag.size >= 2) {
      const current = separation();
      zoom *= current / Math.max(dist, 1);
      dist = current;
      limit();
    } else if (grabbing) {
      cast(e);
      if (ray.ray.intersectPlane(plane, world)) {
        wire.pull(h.worldToLocal(world).sub(initial));
        apps.signal();
        invalidate();
      }
    } else if (moved && !scrolling) {
      apps.highlight("");
      tween = null;
      turnBy(p.x - prev.x, p.y - prev.y);
    }
  });
  function end(e, cancelled) {
    if (!drag.has(e.pointerId)) return;
    if (grabbing) {
      if (!cancelled && vec(e).distanceTo(startPt) > 5) {
        moved = true;
        cast(e);
        if (ray.ray.intersectPlane(plane, world))
          wire.pull(h.worldToLocal(world).sub(initial));
      }
      release(cancelled);
    } else if (
      !cancelled &&
      !moved &&
      startPt &&
      vec(e).distanceTo(startPt) < 7
    )
      trigger(tap);
    drag.delete(e.pointerId);
    tap = null;
    canvas.style.cursor = "";
    apps.highlight("");
  }
  listen("pointerup", (e) => end(e, false));
  listen("lostpointercapture", (e) => end(e, true));
  listen("pointercancel", (e) => end(e, true));
  listen("pointerleave", () => apps.highlight(""));
  listen("wheel", (e) => {
    if (!expanded && !e.shiftKey) return;
    e.preventDefault();
    if (grabbing) return;
    tween = null;
    zoom *= Math.exp(-e.deltaY * 0.001);
    limit();
  });
  // Keyboard shortcuts belong to the focused viewer, never to the rest of the page.
  listen("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    delete canvas.dataset.pointer;
    if (e.key === "Escape" && apps.ss.mode === "home") return;
    if (on && apps.keyboard(e.key)) {
      e.preventDefault();
      return;
    }
    const act = {
      ArrowLeft: () => turnBy(-14, 0),
      ArrowRight: () => turnBy(14, 0),
      ArrowUp: () => turnBy(0, 11),
      ArrowDown: () => turnBy(0, -11),
      " ": () => pause(!paused),
      p: powerSwitch,
      "[": () => adjust(0),
      "]": () => adjust(1),
      Home: () => apps.open("home"),
      "+": () => (zoom *= 1.1),
      "-": () => (zoom /= 1.1),
      w: pluck,
      c: palette,
      a: toggleMenu,
      Enter: toggleMenu,
      t: () => {
        if (on) apps.open("terminal");
      },
      "?": help,
    }[e.key];
    if (act) {
      e.preventDefault();
      tween = null;
      act();
      limit();
    }
  });
  function advance(dt, elapsed = dt) {
    if (!paused) {
      runningTime += dt;
      if (turn) yaw += dt * 0.49;
    }
    apps.tick(!paused ? elapsed : 0);
    if (paused) {
      if (apps.ss.ttl > 0 || apps.ss.signal > 0) refreshScreen();
      apps.ss.ttl = Math.max(0, apps.ss.ttl - dt);
      apps.ss.signal = Math.max(0, apps.ss.signal - dt);
    }
    if (wire.advance(dt)) {
      invalidate();
      if (paused) screenDirty = true;
    }
    moveView(dt);
    if (energy !== Number(on)) {
      energy = paused
        ? Number(on)
        : T.MathUtils.clamp(energy + (on ? 2.7 : -3.5) * dt, 0, 1);
      refreshScreen();
    }
    if (!paused) {
      fanRate = T.MathUtils.lerp(
        fanRate,
        on ? (boost ? 12 : 2.5) : 0,
        1 - Math.exp(-4 * dt),
      );
      obj.rotor.rotation.z += dt * fanRate;
      if (fanRate > 0.02 && Math.cos(yaw) < 0) invalidate();
    }
  }
  function loop(now) {
    // Keep the frame handle live during the tick so invalidations coalesce.
    const interval = wire.moving || tween || turn || grabbing ? 15 : 31;
    if (dirty || now - last >= interval) {
      const elapsed = Math.max(0, (now - time) * 0.001);
      time = last = now;
      advance(Math.min(0.096, elapsed), elapsed);
      if (dirty || (!paused && (on || turn))) draw();
    }
    // Pausing and switching off still allow short animations to finish.
    const moving =
      wire.moving ||
      tween ||
      apps.ss.ttl > 0 ||
      apps.ss.signal > 0 ||
      (!paused && (on || turn || energy > 0 || fanRate > 0.02));
    frame = moving ? requestAnimationFrame(loop) : 0;
  }
  function syncVisibility() {
    cancelAnimationFrame(frame);
    frame = 0;
    invalidate();
  }
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  });
  // Keep the terminal prompt above the phone keyboard, including browsers
  // that only resize the visual viewport when the keyboard opens.
  function fitKeyboard() {
    const viewport = window.visualViewport;
    if (!mobile || !viewport || viewport.scale !== 1) return;
    const editing = document.activeElement === input;
    if (expanded) {
      canvas.closest("dialog").style.height = editing
        ? viewport.height + "px"
        : "";
    } else if (editing) {
      canvas.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }
  input.addEventListener("focus", fitKeyboard, { signal });
  input.addEventListener("blur", fitKeyboard, { signal });
  window.visualViewport?.addEventListener("resize", fitKeyboard, { signal });
  function moveTo(slot, full) {
    input.blur();
    expanded = full;
    if (grabbing) release(true);
    drag.clear();
    slot.append(canvas, input, report);
    resize();
    if (!["home", "scope"].includes(apps.ss.mode)) fly(appPose(apps.ss.mode));
    focusCanvas();
  }
  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    visibility.disconnect();
    listeners.abort();
    player.dispose();
    key.shadow.dispose();
    lighting.dispose();
    const resources = new Set();
    scene.traverse((object) => {
      if (object.geometry && !object.isSprite) resources.add(object.geometry);
      if (object.material) {
        resources.add(object.material);
        if (object.material.map) resources.add(object.material.map);
      }
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    canvas.remove();
    input.remove();
    report.remove();
  }
  try {
    host.append(canvas, input, report);
    theme(document.documentElement.classList.contains("dark"));
    resize();
    draw();
    modeChanged("home");
    sizes.observe(canvas);
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", syncVisibility, { signal });
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    dispose,
    moveTo,
    theme,
    pluck,
    toggleMenu,
    toggleAudio,
    toggleSpin,
    powerSwitch,
    reset: () => apps.open("home"),
    pause,
  };
}
