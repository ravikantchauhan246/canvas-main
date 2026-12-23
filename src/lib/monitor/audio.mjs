// Audio is opt-in. All cues are synthesized locally.
export function audio() {
  let ctx,
    enabled = false;
  function note(freq, at, decay, gain = 0.05, type = "sine", end) {
    const a = ctx.createOscillator(),
      v = ctx.createGain();
    a.type = type;
    a.frequency.setValueAtTime(freq, at);
    if (end) a.frequency.exponentialRampToValueAtTime(end, at + decay);
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(gain, at + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    a.connect(v);
    v.connect(ctx.destination);
    a.start(at);
    a.stop(at + decay + 0.01);
  }
  function cue(event, level = 0.54) {
    if (!enabled) return;
    const t = ctx.currentTime;
    if (event === "pluck") {
      const f = 135 + Math.min(level, 1) * 122;
      note(f * 1.15, t, 0.56, 0.1, "triangle", f * 0.76);
      note(f * 2, t, 0.37, 0.035, "sine", f * 1.6);
      note(f * 3.01, t, 0.19, 0.014);
    } else if (event === "power") {
      [392, 523, 784].forEach((f, i) => note(f, t + i * 0.073, 0.25, 0.04));
    } else if (event === "off") note(390, t, 0.31, 0.05, "triangle", 80);
    else if (event === "win") {
      note(659, t, 0.105);
      note(988, t + 0.052, 0.19);
    } else if (event === "end") {
      note(440, t, 0.17);
      note(330, t + 0.11, 0.3);
    } else note(1060, t, 0.059, 0.028, "sine", 568);
  }
  async function toggle() {
    if (!window.AudioContext) return false;
    try {
      ctx ??= new AudioContext();
      if (ctx.state === "suspended") await ctx.resume();
      enabled = !enabled;
      cue("power");
    } catch {
      enabled = false;
    }
    return enabled;
  }
  return { cue, toggle, dispose: () => ctx?.close() };
}
