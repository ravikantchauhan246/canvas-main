// The CRT is a 1024 x 720 canvas. Buttons are drawn and hit-tested in that
// space using the UV coordinates of the curved glass.
const mint = "#96ffda",
  amber = "#ff904c",
  white = "#e2fff5",
  faint = "#6ec9ad";
const names = ["Profile", "Terminal", "Scope", "Debug"];
const modes = ["profile", "terminal", "scope", "debug"];
function text(c, s, x, y, size, ink = mint, align = "left", w = 600) {
  c.fillStyle = ink;
  c.font = w + " " + size + 'px "JetBrains Mono Variable",monospace';
  c.textAlign = align;
  c.fillText(s, x, y);
}
function path(c, points, color, width = 5) {
  c.lineJoin = "round";
  c.lineCap = "round";
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
}
function frame(c, x, y, w, h, color, fill = "#0b312ae6", r = 15, width = 3) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function bug(c, x, y, s, ink) {
  const pixel = [
    "0100010",
    "0010100",
    "0111110",
    "1101011",
    "0111110",
    "1011101",
    "0100010",
  ];
  c.fillStyle = ink;
  pixel.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === "1")
        c.fillRect(x + (i - 3.5) * s, y + (j - 3.5) * s, s + 0.3, s + 0.3);
    }),
  );
}
function glyph(c, i, x, y, color) {
  c.save();
  c.translate(x, y);
  if (i === 0) {
    frame(c, -54, -38, 108, 76, color, "transparent", 8, 6);
    c.fillStyle = color;
    c.beginPath();
    c.arc(-22, -10, 11, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(-22, 20, 18, Math.PI, 2 * Math.PI);
    c.fill();
    for (let j = 0; j < 2; j++)
      path(
        c,
        [
          [7, -9 + j * 20],
          [35, -9 + j * 20],
        ],
        color,
        5,
      );
  } else if (i === 1) {
    path(
      c,
      [
        [-45, -32],
        [-10, 0],
        [-45, 32],
      ],
      color,
      10,
    );
    path(
      c,
      [
        [0, 31],
        [43, 31],
      ],
      color,
      9,
    );
  } else if (i === 2) {
    path(
      c,
      [
        [-59, 4],
        [-35, 4],
        [-18, -35],
        [1, 37],
        [20, -22],
        [33, 4],
        [59, 4],
      ],
      color,
      8,
    );
  } else bug(c, 0, 0, 11, color);
  c.restore();
}
function trace(c, wire, x, y, w, h, color) {
  const { samples, cursor } = wire;
  const pts = [];
  for (let i = 0; i < samples.length; i++)
    pts.push([
      x + (w * i) / (samples.length - 1),
      y - h * samples[(cursor + i) % samples.length],
    ]);
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 17;
  path(c, pts, color, 6);
  const end = pts[pts.length - 1];
  c.fillStyle = white;
  c.beginPath();
  c.arc(...end, 8, 0, 2 * Math.PI);
  c.fill();
  c.restore();
}
export function consoleApps(wire, ops) {
  const { input, cards, report } = ops;
  const ss = {
    mode: "home",
    page: 0,
    score: 0,
    best: 0,
    remaining: 0,
    slot: 0,
    flash: 0,
    signal: 0,
    gain: 1,
    notice: "",
    ttl: 0,
  };
  let targets = [],
    hover = "",
    history = [],
    historyIndex = 0;
  let lines = [
    "Ready. Enter a command.",
    "whoami    skills    work",
    "build     help      exit",
  ];
  function announce(s) {
    report.textContent = s;
  }
  function notify(s) {
    ss.notice = s;
    ss.ttl = 1.15;
    announce(s);
    ops.draw();
  }
  function open(mode) {
    if (mode !== "terminal" && document.activeElement === input)
      ops.focusCanvas();
    ss.mode = mode;
    ss.page = 0;
    ss.remaining = 0;
    ss.score = 0;
    ss.finished = false;
    ss.ttl = 0;
    hover = "";
    ss.signal = 0;
    targets = [];
    ops.mode(mode);
    ops.draw();
    if (mode === "profile") announce(cards[0].join(", "));
    else if (mode === "terminal" && !matchMedia("(pointer: coarse)").matches)
      input.focus({ preventScroll: true });
    else
      announce(
        mode === "home"
          ? "Home screen"
          : mode === "menu"
            ? "Profile, Terminal, Scope and Debug"
            : mode,
      );
  }
  function tick(dt) {
    ss.signal = Math.max(0, ss.signal - dt);
    ss.ttl = Math.max(0, ss.ttl - dt);
    if (ss.remaining > 0) {
      ss.remaining = Math.max(0, ss.remaining - dt);
      ss.flash = Math.max(0, ss.flash - dt);
      if (!ss.remaining) {
        ss.finished = true;
        ops.sound("end");
        announce("Debug complete. Score " + ss.score);
      }
    }
  }
  function run(value) {
    const cmd = value.trim().toLowerCase();
    if (!cmd) return;
    history.push(value);
    if (history.length > 50) history.shift();
    historyIndex = history.length;
    const answers = {
      help: [
        "whoami  skills   work  time",
        "build   pluck    play  theme",
        "scope   profile  clear exit",
      ],
      whoami: cards[0],
      skills: cards[2].slice(1),
      work: cards[1].slice(1),
      time: [
        new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" }) +
          " IST",
        cards[0][2],
      ],
      build: ["[demo] Compiling...", "✓  Bundle ready", "✓  Build passed"],
      theme: ["Lighting switched."],
      pluck: ["Cable pulse sent."],
      clear: [],
    };
    if (cmd === "exit" || cmd === "home" || cmd === "menu")
      return open(cmd === "home" ? "home" : "menu");
    if (cmd === "play" || cmd === "debug") return open("debug");
    if (cmd === "profile" || cmd === "scope") return open(cmd);
    if (cmd === "theme") ops.theme();
    if (cmd === "pluck") ops.pluck();
    if (cmd === "build") ops.sound("win");
    const result = Object.hasOwn(answers, cmd)
      ? answers[cmd]
      : ["Unknown command. Try help."];
    lines = cmd === "clear" ? [] : ["> " + cmd, ...result];
    announce(lines.join(", "));
    ops.draw();
  }
  input.addEventListener("input", () => ops.draw());
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const value = input.value;
      input.value = "";
      ops.sound("key");
      run(value);
    }
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      historyIndex = Math.max(
        0,
        Math.min(history.length, historyIndex + (e.key === "ArrowUp" ? -1 : 1)),
      );
      input.value = history[historyIndex] || "";
      ops.draw();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      open("menu");
    }
  });
  function activate(key) {
    if (!key) return;
    ops.sound("key");
    if (["menu", "home", ...modes].includes(key)) open(key);
    if (key === "prev" || key === "next") {
      ss.page = (ss.page + (key === "next" ? 1 : 2)) % 3;
      announce(cards[ss.page].join(", "));
    }
    if (key === "type") input.focus({ preventScroll: true });
    if (key === "enter") {
      const value = input.value;
      input.value = "";
      run(value);
    }
    if (key.startsWith("cmd-")) {
      input.value = "";
      run(key.slice(4));
    }
    if (key === "kick") ops.pluck();
    if (key === "gain") ss.gain = ss.gain === 1 ? 2 : ss.gain === 2 ? 0.5 : 1;
    if (key === "start") {
      ops.play();
      ss.score = 0;
      ss.remaining = 15;
      ss.slot = 1;
      ss.flash = 0;
      announce("Tap the bug or use the numbered keys 1 through 6.");
    }
    if (key === "resume") ops.play();
    if (!ops.isPaused() && key === "bug" + ss.slot && ss.remaining > 0) {
      ss.last = ss.slot;
      ss.flash = 0.15;
      ss.slot = (ss.slot + 1 + Math.floor(Math.random() * 5)) % 6;
      ss.score++;
      ss.best = Math.max(ss.best, ss.score);
      ops.sound("win");
      ops.score();
    }
    ops.draw();
  }
  function hit(x, y) {
    if (ss.mode === "home") return "menu";
    return (
      targets.find(
        (v) => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h,
      )?.key || ""
    );
  }
  function highlight(key) {
    if (key !== hover) {
      hover = key;
      ops.draw();
    }
  }
  function draw(c, t) {
    targets = [];
    c.save();
    const add = (key, x, y, w, h) => targets.push({ key, x, y, w, h });
    function button(key, title, x, y, w, h, color = mint, size = 39) {
      add(key, x, y, w, h);
      const active = key === hover;
      frame(
        c,
        x,
        y,
        w,
        h,
        active ? white : color + "9e",
        active ? "#255449" : "#0c302c",
      );
      text(
        c,
        title,
        x + w / 2,
        y + h * 0.5 + size * 0.34,
        size,
        active ? white : color,
        "center",
      );
    }
    if (ss.mode === "home") {
      if (ss.signal > 0 || wire.held) {
        c.fillStyle = "#041d1a";
        c.fillRect(50, 519, 924, 121);
        text(c, "I/O", 90, 598, 39, amber);
        trace(c, wire, 212, 578, 702, 51, mint);
      }
      if (hover === "menu" && !ss.signal) {
        c.fillStyle = "#041d1a";
        c.fillRect(40, 523, 944, 113);
        text(c, "Open apps  ↗", 512, 596, 51, mint, "center");
      }
    } else {
      const menu = ss.mode === "menu";
      button(
        menu ? "home" : "menu",
        menu ? "‹ Home" : "‹ Apps",
        77,
        49,
        218,
        94,
        mint,
        41,
      );
      const name = menu
        ? "RC / APPS"
        : ss.mode === "debug" && ss.remaining > 0
          ? "BUGS " +
            String(ss.score).padStart(2, "0") +
            "   " +
            Math.ceil(ss.remaining) +
            "s"
          : ss.mode.toUpperCase();
      text(c, name, 928, 115, 45, white, "right", 700);
      path(
        c,
        [
          [84, 166],
          [940, 166],
        ],
        "#60ddad65",
        3,
      );
      if (menu) {
        modes.forEach((key, i) => {
          const x = 81 + (i % 2) * 443,
            y = 192 + Math.floor(i / 2) * 232;
          const ink = i === 1 || i === 2 ? amber : mint,
            active = hover === key;
          add(key, x, y, 418, 208);
          frame(
            c,
            x,
            y,
            418,
            208,
            active ? white : ink + "91",
            active ? "#24554b" : "#0a302cf7",
            17,
            active ? 6 : 3,
          );
          glyph(c, i, x + 209, y + 72, ink);
          text(c, names[i], x + 209, y + 174, 47, white, "center");
        });
      } else if (ss.mode === "profile") {
        const [title, ...body] = cards[ss.page];
        text(c, title, 87, 272, ss.page === 0 ? 74 : 68, mint, "left", 800);
        body.forEach((s, j) =>
          text(
            c,
            s,
            91,
            353 + j * 61,
            ss.page === 0 ? 50 : 44,
            j === 0 ? white : faint,
          ),
        );
        button("prev", "‹", 86, 522, 178, 105);
        button("next", "Next ›", 662, 522, 270, 105, amber, 44);
        text(c, "0" + (ss.page + 1) + " / 03", 461, 592, 43, white, "center");
      } else if (ss.mode === "terminal") {
        lines
          .slice(-4)
          .forEach((v, i) =>
            text(c, v, 82, 225 + i * 56, 46, v.startsWith(">") ? amber : white),
          );
        add("type", 70, 407, 708, 116);
        frame(c, 78, 416, 691, 98, mint + "90", "#021b17");
        text(c, "> " + input.value, 99, 481, 45, mint);
        if (t % 1 < 0.6) {
          c.fillStyle = amber;
          c.fillRect(100 + 27.1 * (input.value.length + 2), 445, 22, 43);
        }
        button("enter", "↵", 784, 416, 153, 98, amber, 52);
        ["help", "skills", "work", "build"].forEach((v, i) =>
          button("cmd-" + v, v, 80 + 216 * i, 543, 201, 96, mint, 39),
        );
      } else if (ss.mode === "scope") {
        text(c, wire.held ? "CABLE HELD" : "CABLE MOTION", 87, 229, 39, mint);
        text(
          c,
          Math.round(Math.min(1, wire.level) * 100) + "%",
          924,
          229,
          39,
          amber,
          "right",
        );
        frame(c, 80, 255, 854, 236, "#72ceac66", "#041c1a", 12, 3);
        for (let i = 1; i < 14; i++)
          path(
            c,
            [
              [80 + i * 61, 258],
              [80 + i * 61, 488],
            ],
            "#467d6655",
            2,
          );
        for (let i = 1; i < 4; i++)
          path(
            c,
            [
              [81, 255 + i * 59],
              [930, 255 + i * 59],
            ],
            "#59958277",
            2,
          );
        c.save();
        c.beginPath();
        c.rect(80, 257, 852, 232);
        c.clip();
        trace(c, wire, 89, 373, 831, 112 * ss.gain, mint);
        c.restore();
        add("kick", 78, 242, 855, 262);
        button("gain", "Gain " + ss.gain + "×", 82, 525, 350, 107);
        button("kick", "Pluck wire", 454, 525, 476, 107, amber, 46);
      } else if (ss.mode === "debug") {
        if (!ss.remaining) {
          bug(c, 512, 256, 17, amber);
          text(
            c,
            ss.finished
              ? "Score " + ss.score + "   Best " + ss.best
              : "Catch the bugs",
            512,
            420,
            67,
            white,
            "center",
            800,
          );
          text(c, "Tap each bug in 15 seconds", 512, 488, 43, mint, "center");
          button(
            "start",
            ss.finished ? "Play again" : "Start",
            235,
            525,
            554,
            112,
            amber,
            48,
          );
        } else if (ops.isPaused()) {
          text(c, "Paused", 512, 347, 76, white, "center");
          button("resume", "Resume", 235, 410, 554, 114, amber, 48);
        } else {
          for (let i = 0; i < 6; i++) {
            const x = 81 + (i % 3) * 292,
              y = 189 + Math.floor(i / 3) * 231;
            add("bug" + i, x - 7, y - 8, 289, 229);
            frame(
              c,
              x,
              y,
              273,
              211,
              i === ss.slot ? amber : "#55957d80",
              hover === "bug" + i ? "#20564f" : "#07231e",
              14,
            );
            text(c, String(i + 1), x + 17, y + 47, 33, faint);
            if (ss.slot === i)
              bug(c, x + 137, y + 105 + 6 * Math.sin(t * 6), 18, amber);
            if (ss.flash > 0 && ss.last === i)
              text(c, "+1", x + 137, y + 123, 55, mint, "center");
          }
        }
      }
    }
    if (ss.ttl > 0) {
      frame(c, 210, 308, 604, 101, amber, "#10231fee");
      text(c, ss.notice, 512, 376, 43, white, "center");
    }
    c.restore();
  }
  return {
    ss,
    open,
    tick,
    hit,
    highlight,
    activate,
    notify,
    draw,
    signal() {
      ss.signal = 2.3;
    },
    keyboard(k) {
      if (k === "Escape") {
        open(ss.mode === "menu" ? "home" : "menu");
        return true;
      }
      if (ss.mode === "menu" && /^[1-4]$/.test(k)) {
        open(modes[Number(k) - 1]);
        return true;
      }
      if (ss.mode === "profile" && (k === "ArrowLeft" || k === "ArrowRight")) {
        activate(k === "ArrowLeft" ? "prev" : "next");
        return true;
      }
      if (ss.mode === "debug") {
        if (k === "Enter" && !ss.remaining) {
          activate("start");
          return true;
        }
        if (/^[1-6]$/.test(k)) {
          activate("bug" + (Number(k) - 1));
          return true;
        }
      }
      return false;
    },
  };
}
