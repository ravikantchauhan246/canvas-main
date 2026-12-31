// Both the main thread and worker load the same assets in parallel. A missing
// bake (e.g. cached JS during deployment) falls back to the original room.
export async function loadScene(font) {
  const [{ createScene }, room] = await Promise.all([
    import("./scene.mjs"),
    fetch("/monitor/room-v1.bin")
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .catch(() => null),
    font,
  ]);
  return (canvas, options, emit) => createScene(canvas, options, emit, room);
}
