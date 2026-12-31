// One-time asset generation. Run with Playwright and Chromium when changing
// RoomEnvironment, the blur radius, material roughness or Three's PMREM format.
const { chromium } = require("playwright");
const { writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");

async function bake() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    const three = dirname(require.resolve("three"));
    await page.route("http://bake.local/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/") {
        return route.fulfill({
          contentType: "text/html",
          body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
        });
      }
      return route.fulfill({
        path:
          path === "/room.js"
            ? require.resolve("three/addons/environments/RoomEnvironment.js")
            : join(three, path),
        contentType: "text/javascript",
      });
    });
    await page.goto("http://bake.local/");
    const pixels = await page.evaluate(async () => {
      const T = await import("three");
      const { RoomEnvironment } = await import("/room.js");
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      const room = new T.PMREMGenerator(renderer).fromScene(
        new RoomEnvironment(),
        0.05,
      );
      const gl = renderer.getContext();
      const data = [];
      // Cube textures reverse the X axis compared to rendered environments.
      for (const face of [1, 0, 2, 3, 4, 5]) {
        for (let lod = 2; lod <= 5; lod++) {
          const size = room.width >> lod;
          const rgba = new Float32Array(size * size * 4);
          renderer.setRenderTarget(room, face, lod);
          gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, rgba);
          if (gl.getError() || !rgba.some(Boolean))
            throw Error("Could not read lighting");
          for (let i = 0; i < size * size; i++) {
            const j = 4 * (i ^ (size - 1));
            const value = rgba[j];
            if (value !== rgba[j + 1] || value !== rgba[j + 2])
              throw Error("Expected neutral lighting");
            data.push(T.DataUtils.toHalfFloat(value));
          }
        }
      }
      return data;
    });
    writeFileSync(
      join(__dirname, "../public/monitor/room-v1.bin"),
      new Uint16Array(pixels),
    );
  } finally {
    await browser.close();
  }
}

bake();
