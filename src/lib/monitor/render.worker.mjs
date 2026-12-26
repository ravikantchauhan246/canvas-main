// The worker owns its context, textures, physics and render loop. Never transfer
// frame images through the page or make input wait for a render round trip.
function emit(type, value) {
  self.postMessage({ type, value });
}

async function start({ canvas, options, fontUrl }) {
  canvas.addEventListener("webglcontextlost", () => emit("failed"));
  if (
    !self.requestAnimationFrame ||
    !canvas.getContext("webgl2", { alpha: true, antialias: true })
  ) {
    emit("failed");
    return;
  }
  // Workers have their own FontFaceSet. Use the same cached face as the page.
  const face = new FontFace(
    "JetBrains Mono Variable",
    'url("' + fontUrl + '")',
    {
      weight: "100 900",
    },
  );
  const [{ createScene }] = await Promise.all([
    import("./scene.mjs"),
    face.load(),
  ]);
  self.fonts.add(face);
  const scene = createScene(canvas, options, emit);
  self.onmessage = ({ data }) => scene[data.type](data.value);
  requestAnimationFrame(() => emit("ready"));
}

self.onmessage = ({ data }) => {
  self.onmessage = null;
  start(data).catch(() => emit("failed"));
};
