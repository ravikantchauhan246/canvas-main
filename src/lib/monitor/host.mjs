import { loadScene } from "./load.mjs";
import { audio } from "./audio.mjs";

// Browsers must decide whether to scroll synchronously at touchstart. The
// worker sends the current cable projection in canvas-relative coordinates.
export function nearWire(points, rect, x, y) {
  if (!points) return false;
  for (let i = 4; i < points.length - 4; i += 2) {
    const dx = x - rect.left - points[i] * rect.width;
    const dy = y - rect.top - points[i + 1] * rect.height;
    if (dx * dx + dy * dy < 19 * 19) return true;
  }
  return false;
}

export function mountMonitor(
  canvas,
  host,
  { cards, onChange, toggleTheme, help, failed, threaded },
) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(pointer: coarse)").matches;
  const mobile = coarse || host.clientWidth < 480;
  const player = audio();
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
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "RC-01 interactive computer. Tap the screen for apps or drag to rotate. Press ? for controls.",
  );

  let worker, scene, status, wire, typing;
  let expanded = false,
    scrolling = false,
    visible = false,
    ready = false;
  function size(el) {
    return { width: el.clientWidth, height: el.clientHeight, devicePixelRatio };
  }
  function send(type, value) {
    if (signal.aborted || !ready) return;
    if (worker) worker.postMessage({ type, value });
    else scene[type](value);
  }
  function focusCanvas() {
    canvas.dataset.pointer = "";
    canvas.focus({ preventScroll: true });
  }
  function focusInput() {
    input.focus({ preventScroll: true });
  }
  function syncVisibility() {
    send("setVisible", visible && !document.hidden && (expanded || !scrolling));
  }
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  });
  const sizes = new ResizeObserver(() => send("resize", size(canvas)));
  const options = {
    cards,
    mobile,
    coarse,
    touch: navigator.maxTouchPoints > 0,
    size: size(host),
    reduced: reduced.matches,
    dark: document.documentElement.classList.contains("dark"),
  };

  function emit(type, value) {
    if (signal.aborted) return;
    switch (type) {
      case "ready": {
        // Commit the complete first frame and the controls together.
        ready = true;
        host.append(canvas, input, report);
        const dark = document.documentElement.classList.contains("dark");
        if (options.dark !== dark) send("theme", dark);
        if (options.reduced !== reduced.matches)
          send("setReduced", reduced.matches);
        sizes.observe(canvas);
        visibility.observe(canvas);
        onChange(status);
        break;
      }
      case "status":
        status = value;
        if (ready) onChange(value);
        break;
      case "wire":
        wire = value;
        break;
      case "cursor":
        canvas.style.cursor = value.cursor;
        canvas.title = value.title;
        break;
      case "focusCanvas":
        focusCanvas();
        break;
      case "focusInput":
        focusInput();
        break;
      case "leaveInput":
        if (document.activeElement === input) focusCanvas();
        break;
      case "typing":
        typing = value;
        break;
      case "setText":
        input.value = value;
        break;
      case "announce":
        report.textContent = value;
        break;
      case "sound":
        player.cue(...value);
        break;
      case "toggleTheme":
        toggleTheme();
        break;
      case "help":
        help();
        break;
      case "failed":
        failed();
        break;
    }
  }
  async function start() {
    if (threaded) {
      worker = new Worker(new URL("./render.worker.mjs", import.meta.url));
      worker.onmessage = ({ data }) => emit(data.type, data.value);
      worker.onerror = (event) => {
        event.preventDefault();
        emit("failed");
      };
      const offscreen = canvas.transferControlToOffscreen();
      const fontUrl = new URL(
        "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
        import.meta.url,
      ).href;
      worker.postMessage({ canvas: offscreen, options, fontUrl }, [offscreen]);
      return;
    }
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl || gl.isContextLost()) return;
    const createScene = await loadScene(
      document.fonts.load('600 48px "JetBrains Mono Variable"').catch(() => []),
    );
    if (signal.aborted || gl.isContextLost()) return;
    scene = createScene(canvas, options, emit);
    emit("ready");
  }

  function listen(type, fn) {
    canvas.addEventListener(type, fn, { signal });
  }
  function pointer(e) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return {
      clientX: e.clientX,
      clientY: e.clientY,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      rect: { left, top, width, height },
    };
  }
  listen("blur", () => delete canvas.dataset.pointer);
  canvas.addEventListener(
    "touchstart",
    (e) => {
      const touch = e.touches[0];
      if (
        e.cancelable &&
        (expanded ||
          e.touches.length > 1 ||
          nearWire(
            wire,
            canvas.getBoundingClientRect(),
            touch.clientX,
            touch.clientY,
          ))
      )
        e.preventDefault();
    },
    { passive: false, signal },
  );
  listen("pointerdown", (e) => {
    if (e.button !== 0) return;
    typing = undefined;
    if (e.pointerType !== "touch") focusCanvas();
    else canvas.dataset.pointer = "";
    canvas.setPointerCapture(e.pointerId);
    send("down", pointer(e));
  });
  listen("pointermove", (e) => send("move", pointer(e)));
  listen("pointerup", (e) => {
    // iOS requires direct user activation to bring up the software keyboard.
    if (typing === e.pointerId) focusInput();
    typing = undefined;
    send("up", pointer(e));
  });
  const cancel = (e) => send("cancel", { pointerId: e.pointerId });
  listen("lostpointercapture", cancel);
  listen("pointercancel", cancel);
  listen("pointerleave", () => send("leave"));
  listen("wheel", (e) => {
    if (!expanded && !e.shiftKey) return;
    e.preventDefault();
    send("wheel", e.deltaY);
  });
  listen("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    delete canvas.dataset.pointer;
    const key = e.key;
    if (key === "Escape" && status.mode === "home") return;
    if (
      ![
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Escape",
        "Enter",
        "Home",
        " ",
        "[",
        "]",
        "+",
        "-",
        "p",
        "w",
        "c",
        "a",
        "t",
        "?",
      ].includes(key) &&
      !/^[1-6]$/.test(key)
    )
      return;
    e.preventDefault();
    send("keypress", key);
  });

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
  input.addEventListener("input", () => send("edit", input.value), { signal });
  input.addEventListener(
    "keydown",
    (e) => {
      if (
        e.isComposing ||
        !["Enter", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)
      )
        return;
      e.preventDefault();
      if (e.key === "Escape") e.stopPropagation();
      if (e.key === "Enter") input.value = "";
      send("inputKey", e.key);
    },
    { signal },
  );
  input.addEventListener("focus", fitKeyboard, { signal });
  input.addEventListener("blur", fitKeyboard, { signal });
  window.visualViewport?.addEventListener("resize", fitKeyboard, { signal });
  reduced.addEventListener("change", (e) => send("setReduced", e.matches), {
    signal,
  });
  document.addEventListener("visibilitychange", syncVisibility, { signal });
  start().catch(() => emit("failed"));

  return {
    get ready() {
      return ready;
    },
    theme: (dark) => send("theme", dark),
    reset: () => send("reset"),
    toggleMenu: () => send("toggleMenu"),
    pause: (value) => send("pause", value),
    toggleSpin: () => send("toggleSpin"),
    toggleAudio: async () => send("setAudio", await player.toggle()),
    powerSwitch: () => send("powerSwitch"),
    setScrolling(value) {
      scrolling = value;
      syncVisibility();
    },
    moveTo(slot, full) {
      if (!ready) return;
      input.blur();
      expanded = full;
      syncVisibility();
      slot.append(canvas, input, report);
      send("moveTo", { full, size: size(canvas) });
      focusCanvas();
    },
    dispose() {
      listeners.abort();
      sizes.disconnect();
      visibility.disconnect();
      player.dispose();
      worker?.terminate();
      scene?.dispose();
      canvas.remove();
      input.remove();
      report.remove();
    },
  };
}
