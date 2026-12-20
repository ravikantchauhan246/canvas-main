"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import type { mountScene } from "@/lib/sculpture";

const studies = ["Trefoil", "Continuum", "Helix"];

export function Sculpture() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountScene> | null>(null);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => setPaused(reduced.matches);
    preference();
    reduced.addEventListener("change", preference);
    let mounted = true;
    function loseContext() {
      scene.current?.dispose();
      scene.current = null;
      setReady(false);
    }
    el.addEventListener("webglcontextlost", loseContext);
    if (el.getContext("webgl2", { alpha: true, antialias: true })) {
      import("@/lib/sculpture")
        .then(({ mountScene }) => {
          if (!mounted) return;
          scene.current = mountScene(el);
          setReady(true);
        })
        .catch(() => {
          /* The static renders remain usable without WebGL. */
        });
    }
    return () => {
      mounted = false;
      reduced.removeEventListener("change", preference);
      el.removeEventListener("webglcontextlost", loseContext);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.update(index, !paused);
  }, [index, paused, ready]);

  function change(by: number) {
    setIndex((i) => (i + by + studies.length) % studies.length);
  }
  return (
    <>
      <div className="art">
        <div
          className="sculpture"
          style={
            ready
              ? undefined
              : { backgroundImage: "url(/study-" + index + ".webp)" }
          }
        >
          <canvas
            ref={canvas}
            aria-hidden="true"
            className={ready ? "live" : undefined}
            onPointerDown={(e) => {
              if (!ready || !e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (
                drag.current &&
                e.currentTarget.hasPointerCapture(e.pointerId)
              ) {
                scene.current?.rotate(
                  e.clientX - drag.current.x,
                  e.clientY - drag.current.y,
                );
                drag.current = { x: e.clientX, y: e.clientY };
              }
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        </div>
      </div>
      <div className="controls" role="group" aria-label="3D sculptures">
        {ready && (
          <button
            className="icon-button playback"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Play sculpture" : "Pause sculpture"}
          >
            {paused ? (
              <Play size={14} fill="currentColor" />
            ) : (
              <Pause size={14} fill="currentColor" />
            )}
          </button>
        )}
        <span className="counter" aria-live="polite" aria-atomic="true">
          <span className="visually-hidden">{studies[index]} </span>0{index + 1}{" "}
          <span className="track" aria-hidden="true">
            <i style={{ left: (index * 100) / 3 + "%" }} />
          </span>{" "}
          <span>03</span>
        </span>
        <button
          className="circle icon-button"
          aria-label="Previous sculpture"
          onClick={() => change(-1)}
        >
          <ArrowLeft size={19} />
        </button>
        <button
          className="circle icon-button"
          aria-label="Next sculpture"
          onClick={() => change(1)}
        >
          <ArrowRight size={19} />
        </button>
      </div>
    </>
  );
}
