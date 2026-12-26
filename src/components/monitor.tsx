"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  CircleHelp,
  Expand,
  House,
  LayoutGrid,
  Moon,
  Pause,
  Play,
  Power,
  Rotate3D,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { mountMonitor } from "@/lib/monitor/scene.mjs";

type MonitorScene = ReturnType<typeof mountMonitor>;
type Status = {
  mode: string;
  hint: string;
  paused: boolean;
  powered: boolean;
  spinning: boolean;
  audible: boolean;
};

export function Monitor({ cards }: { cards: string[][] }) {
  const stage = useRef<HTMLDivElement>(null);
  const large = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const guide = useRef<HTMLDialogElement>(null);
  const scene = useRef<MonitorScene | null>(null);
  const resume = useRef(false);
  const [status, setStatus] = useState<Status | null>(null);
  const { resolvedTheme, setTheme } = useTheme();

  function toggleTheme() {
    setTheme(
      document.documentElement.classList.contains("dark") ? "light" : "dark",
    );
  }
  // next-themes replaces setTheme on each switch. Keep the WebGL scene alive.
  const switchLighting = useEffectEvent(toggleTheme);

  function help() {
    resume.current = !status?.paused;
    if (resume.current) scene.current?.pause(true);
    guide.current?.showModal();
  }
  const showGuide = useEffectEvent(help);

  useEffect(() => {
    const host = stage.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const canvas = document.createElement("canvas");
    let nearby = false;
    let loading = false;

    function release() {
      scene.current?.dispose();
      scene.current = null;
    }
    function fallback() {
      guide.current?.close();
      viewer.current?.close();
      release();
      setStatus(null);
    }
    function needed() {
      return !signal.aborted && nearby && !document.hidden && !scene.current;
    }
    async function load() {
      if (loading || !needed()) return;
      loading = true;
      try {
        const gl = canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
        });
        if (!gl || gl.isContextLost()) return;
        const [mod] = await Promise.all([
          import("@/lib/monitor/scene.mjs"),
          document.fonts
            .load('600 48px "JetBrains Mono Variable"')
            .catch(() => []),
        ]);
        // The visitor may have already scrolled away while Three.js loaded.
        if (!needed() || gl.isContextLost()) return;
        scene.current = mod.mountMonitor(canvas, host, {
          cards,
          onChange: setStatus,
          toggleTheme: () => switchLighting(),
          help: () => showGuide(),
        });
      } catch {
        if (!signal.aborted) fallback();
      } finally {
        loading = false;
      }
    }

    // Reuse the restored context instead of allocating another one on each loss.
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        fallback();
      },
      { signal },
    );
    canvas.addEventListener("webglcontextrestored", load, { signal });
    document.addEventListener("visibilitychange", load, { signal });
    const observer = new IntersectionObserver(
      ([entry]) => {
        nearby = entry.isIntersecting;
        if (nearby) void load();
      },
      { rootMargin: "150px" },
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      controller.abort();
      release();
    };
  }, [cards]);

  useEffect(() => {
    scene.current?.theme(resolvedTheme === "dark");
  }, [resolvedTheme]);

  function expand() {
    viewer.current?.showModal();
    scene.current?.moveTo(large.current!, true);
  }

  function controls(full: boolean) {
    if (!status) return null;
    const { mode, paused, powered, spinning } = status;
    const AppIcon = mode === "menu" ? House : LayoutGrid;
    const PlayIcon = paused ? Play : Pause;
    return (
      <div
        className={full ? "rc-toolbar" : "rc-controls"}
        role="group"
        aria-label="Monitor controls"
      >
        {full && (
          <button
            type="button"
            title="Reset view"
            aria-label="Reset view"
            onClick={() => scene.current?.reset()}
          >
            <RotateCcw />
          </button>
        )}
        <button
          type="button"
          className="rc-apps"
          aria-label={mode === "menu" ? "Monitor home" : "Open monitor apps"}
          onClick={() => scene.current?.toggleMenu()}
        >
          <AppIcon />
          <span>{mode === "menu" ? "Home" : "Apps"}</span>
        </button>
        {full && (
          <button
            type="button"
            aria-pressed={spinning}
            aria-label="Spin monitor"
            title="Spin monitor"
            onClick={() => scene.current?.toggleSpin()}
          >
            <Rotate3D />
            <span>Spin</span>
          </button>
        )}
        <button
          type="button"
          aria-label={paused ? "Play monitor" : "Pause monitor"}
          title={paused ? "Play" : "Pause"}
          onClick={() => scene.current?.pause(!paused)}
        >
          <PlayIcon fill="currentColor" size={15} />
          {full && <span>{paused ? "Play" : "Pause"}</span>}
        </button>
        <button
          type="button"
          className="rc-power"
          aria-pressed={!powered}
          title="Toggle monitor power"
          aria-label="Toggle monitor power"
          onClick={() => scene.current?.powerSwitch()}
        >
          <Power />
          {full && <span>Power</span>}
        </button>
        {!full && (
          <button
            type="button"
            aria-label="Expand monitor"
            title="Expand monitor"
            onClick={expand}
          >
            <Expand />
          </button>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="art">
        <div
          ref={stage}
          className={status ? "rc-stage" : "rc-stage rc-poster"}
          role="group"
          aria-label="RC-01 interactive developer terminal"
        />
      </div>
      {controls(false)}
      <dialog
        className="rc-viewer"
        aria-label="RC-01 developer terminal"
        ref={viewer}
        onClose={() => scene.current?.moveTo(stage.current!, false)}
      >
        <div className="rc-top">
          <b>
            RC–01<span>.</span>
          </b>
          <button
            type="button"
            title="Interaction guide"
            aria-label="Interaction guide"
            onClick={help}
          >
            <CircleHelp />
          </button>
          <button
            type="button"
            title="Toggle sound"
            aria-label="Monitor sound"
            aria-pressed={status?.audible}
            onClick={() => scene.current?.toggleAudio()}
          >
            {status?.audible ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            type="button"
            title="Toggle theme"
            aria-label="Switch lighting"
            onClick={toggleTheme}
          >
            {status && resolvedTheme === "dark" ? <Sun /> : <Moon />}
          </button>
          <button
            type="button"
            title="Close"
            aria-label="Close monitor"
            onClick={() => viewer.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="rc-large" ref={large} />
        <small>{status?.hint}</small>
        {controls(true)}
      </dialog>
      <dialog
        ref={guide}
        className="rc-guide"
        aria-label="Monitor controls guide"
        onClose={() => {
          if (resume.current) scene.current?.pause(false);
          resume.current = false;
        }}
      >
        <button
          type="button"
          className="icon-button circle"
          aria-label="Close guide"
          onClick={() => guide.current?.close()}
        >
          <X size={18} />
        </button>
        <h3>
          Explore RC–01<span>.</span>
        </h3>
        <dl>
          <dt>Screen · A</dt>
          <dd>
            Tap the glass to open the apps. Choose 1–4 or tap a tile. Esc takes
            you back.
          </dd>
          <dt>Orange cable · W</dt>
          <dd>
            Pull and release, or tap to pluck. Open Scope to see the vibration.
          </dd>
          <dt>Profile</dt>
          <dd>
            Tap the RC–01 badge. Browse experience and skills with the arrows.
          </dd>
          <dt>Terminal · T</dt>
          <dd>
            Tap the prompt, type help, then press Enter. Try whoami, skills,
            work or pluck. Build messages are simulated.
          </dd>
          <dt>Debug</dt>
          <dd>Tap the bug or press its number. You have 15 seconds.</dd>
          <dt>Status light · C</dt>
          <dd>
            Tap the light beside the brightness buttons to change the screen
            color.
          </dd>
          <dt>Hardware</dt>
          <dd>
            Tap the rear fan for turbo speed or a top latch to switch the
            lighting. P toggles power. [ and ] adjust brightness.
          </dd>
          <dt>View</dt>
          <dd>
            Drag to rotate. Pinch, use + and −, or scroll in the expanded view
            to zoom. Press Space to pause or Home to reset.
          </dd>
        </dl>
      </dialog>
    </>
  );
}
