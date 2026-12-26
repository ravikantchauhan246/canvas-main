import * as T from "three";
export function texture(w, h, draw) {
  const c =
    typeof document === "undefined"
      ? new OffscreenCanvas(w, h)
      : document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw?.(c.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function label(c, t, x, y, s, color, align = "left", weight = 600) {
  c.textAlign = align;
  c.fillStyle = color;
  c.font = weight + " " + s + 'px "JetBrains Mono Variable",monospace';
  c.fillText(t, x, y);
}
function line(c, x, y, X, Y, color, lw = 2) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
export function crt(scale = 1) {
  const W = 1024,
    H = 720,
    mint = "#96ffda",
    amber = "#ff8a3d",
    green = "#4fcba7";
  const panel = texture(W * scale, H * scale),
    ctx = panel.image.getContext("2d");
  ctx.scale(scale, scale);
  panel.generateMipmaps = true;
  panel.minFilter = T.LinearMipmapLinearFilter;
  const logo = texture(W, H, (c) => {
    function shape(points, fill) {
      c.fillStyle = fill;
      c.beginPath();
      points.forEach(([x, y]) => c.lineTo(x, y));
      c.closePath();
      c.fill();
    }
    for (const sign of [-1, 1]) {
      shape(
        [
          [97, -121],
          [97, -65],
          [177, 0],
          [97, 65],
          [97, 121],
          [247, 0],
        ].map(([x, y]) => [512 + sign * x, 312 + y]),
        mint,
      );
    }
    shape(
      [
        [534, 172],
        [589, 172],
        [490, 452],
        [435, 452],
      ],
      amber,
    );
  });
  // Cache the glow so mobile browsers don't blur the full panel on each frame.
  const litLogo = texture(W, H, (c) => {
    c.shadowColor = "#54ffbd9c";
    c.shadowBlur = 34;
    c.drawImage(logo.image, 0, 0);
    c.shadowBlur = 8;
    c.shadowColor = "#92ffd273";
    c.drawImage(logo.image, 0, 0);
  });
  const optics = texture(W, H, (c) => {
    const shade = c.createRadialGradient(510, 352, 170, 510, 352, 615);
    shade.addColorStop(0, "#02080700");
    shade.addColorStop(0.72, "#02150f28");
    shade.addColorStop(1, "#000c");
    box(c, 0, 0, W, H, shade);
    for (let y = 0; y < H; y += 4) box(c, 0, y, W, 1.5, "#02110c55");
    // Emulate elongated softboxes across a curved CRT.
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(530, 0);
    c.quadraticCurveTo(40, 135, 0, 520);
    c.fillStyle = "#dffff714";
    c.fill();
    c.beginPath();
    c.moveTo(24, 225);
    c.quadraticCurveTo(30, 38, 95, 31);
    c.lineTo(298, 22);
    c.quadraticCurveTo(80, 49, 24, 225);
    c.fillStyle = "#f5ffff25";
    c.fill();
    c.beginPath();
    c.moveTo(1013, 462);
    c.quadraticCurveTo(1004, 675, 965, 678);
    c.lineTo(743, 699);
    c.quadraticCurveTo(953, 655, 1013, 462);
    c.fillStyle = "#fff2e10d";
    c.fill();
  });
  const messages = ["pnpm dev", "git status", "pnpm build", "pnpm test"];
  const replies = [
    "server ready",
    "tree clean",
    "build passed",
    "tests passed",
  ];
  function paint(t, on = true, energy = 1, apps = null, tint = 0) {
    const c = ctx;
    const step = Math.floor(t / 5) % 4,
      sec = t % 5;
    const g = c.createRadialGradient(510, 340, 70, 510, 353, 600);
    g.addColorStop(0, "#0b3730");
    g.addColorStop(0.62, "#062323");
    g.addColorStop(1, "#020e12");
    box(c, 0, 0, W, H, on ? g : "#101819");
    if (on) {
      for (let x = 0; x <= W; x += 48) line(c, x, 0, x, H, "#6acfb015", 1.3);
      for (let y = 0; y <= 480; y += 48) line(c, 0, y, W, y, "#6acfb014", 1.3);
      // A faint receding wire grid follows the raster at the horizon.
      for (let i = -14; i <= 14; i++)
        line(c, 512 + i * 40, 480, 512 + i * 125, 720, "#4ed5a433", 1.6);
      for (let i = 0; i < 10; i++) {
        const y = 480 + Math.pow((i + ((t * 0.8) % 1)) / 10, 2) * 265;
        line(c, 0, y, W, y, "#4ed5a43a", 1.7);
      }
      if (!apps || apps.ss.mode === "home") {
        for (let x = 0; x < 4; x++)
          box(c, 88 + x * 12, 78 - x * 5, 7, 12 + x * 5, mint);
        label(c, "RC / DEV", 153, 94, 30, mint);
        label(c, "ONLINE", 890, 94, 29, green, "right");
        c.fillStyle = mint;
        c.beginPath();
        c.arc(917, 84, 8 + 2 * Math.sin(t * 4), 0, 7);
        c.fill();
        line(c, 83, 122, 941, 122, "#7aedc773", 2);
        const y = Math.sin((2 * Math.PI * t) / 5) * 7;
        c.drawImage(litLogo.image, 0, y);
        const reply = sec > 3.28;
        const text = reply
          ? replies[step]
          : messages[step].slice(0, Math.max(0, Math.floor(sec * 8)));
        const s = 49,
          l =
            512 -
            (((reply ? text : messages[step]).length + 3) * s * 0.602) / 2;
        box(c, 0, 532, 1024, 98, "#031916ad");
        label(c, reply ? "✓" : ">", l, 598, 53, reply ? mint : amber);
        label(c, text, l + s * 1.2, 598, s, "#d6ffe9");
        c.shadowBlur = 0;
        if (!reply && (sec < 1.4 || t % 1 < 0.59))
          box(c, l + (text.length + 2.2) * s * 0.602, 559, 25, 44, amber);
      }
      c.shadowBlur = 0;
      apps?.draw(c, t);
      const py = ((t / 4) % 1) * 950 - 160;
      const scan = c.createLinearGradient(0, py, 0, py + 125);
      scan.addColorStop(0, "#9affd400");
      scan.addColorStop(1, "#9affd417");
      box(c, 0, py, W, 125, scan);
    }
    if (on && energy < 1) {
      const radius = Math.max(2, 360 * energy ** 2.7);
      const w = W * Math.min(1, energy * 3.8);
      box(c, 0, 0, W, 360 - radius, "#101819");
      box(c, 0, 360 + radius, W, 360 - radius, "#101819");
      box(c, 0, 0, (W - w) / 2, H, "#101819");
      box(c, (W + w) / 2, 0, (W - w) / 2, H, "#101819");
      c.save();
      c.globalAlpha = 1 - Math.min(1, energy * 1.7);
      c.shadowColor = "#54ffbd";
      c.shadowBlur = 22;
      box(c, (W - w) / 2, 360 - radius, w, radius * 2, "#dffff0");
      c.restore();
    }
    if (tint && on) {
      c.save();
      c.globalCompositeOperation = "color";
      box(c, 0, 0, W, H, tint === 1 ? "#ffad36" : "#c688ff");
      c.restore();
    }
    c.drawImage(optics.image, 0, 0);
    panel.needsUpdate = true;
  }
  paint(1.45);
  return { panel, paint };
}
export function decal(kind) {
  return texture(768, 224, (c) => {
    const ink = "#242624",
      white = "#f9f1df",
      orange = "#ef5421";
    if (kind === "logo") {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(43 + i * 54, 37);
        c.transform(1, 0, -0.27, 1, 0, 0);
        box(c, 0, 0, 39, 150, orange);
        c.restore();
      }
      c.font = '800 164px "JetBrains Mono Variable"';
      c.fillStyle = ink;
      c.fillText("RC-01", 212, 172);
    } else if (kind === "id") {
      label(c, "RC     01", 35, 140, 126, white, "left", 800);
      label(c, "//", 336, 126, 95, orange);
      label(c, "D E V   T E R M I N A L", 49, 200, 41, white);
    } else if (kind === "barcode") {
      for (let i = 30; i < 747; ) {
        const width = 2 + ((i * 723) % 9);
        box(c, i, 16, width, 125, ink);
        i += width + 2 + (i % 4);
      }
      label(c, "R C – 0 1    /    P N Q    2 4 6", 35, 200, 36, ink);
    } else if (kind === "caution") {
      box(c, 0, 0, 768, 224, "#ff7125");
      c.strokeStyle = ink;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(48, 180);
      c.lineTo(126, 40);
      c.lineTo(206, 180);
      c.closePath();
      c.stroke();
      label(c, "!", 125, 158, 85, ink, "center", 800);
      label(c, "HIGH VOLTAGE", 245, 104, 64, ink, "left", 800);
      label(c, "SERVICE ACCESS", 250, 163, 45, ink);
    } else if (kind === "power") {
      c.strokeStyle = white;
      c.lineWidth = 20;
      c.beginPath();
      c.arc(384, 120, 78, -1.02, Math.PI * 2 - 2.12);
      c.stroke();
      line(c, 384, 12, 384, 125, white, 20);
    } else if (kind === "stripes") {
      c.transform(1, 0, -0.5, 1, 0, 0);
      for (let i = 0; i < 9; i++) box(c, i * 110, 0, 60, 224, ink);
    } else if (kind === "port") {
      label(c, "I/O    01", 384, 162, 134, white, "center", 700);
    }
  });
}
