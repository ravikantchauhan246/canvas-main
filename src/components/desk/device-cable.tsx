import { useEffect, useRef } from "react";
import { keypadCable } from "@/lib/keypad-cable";

const initial = keypadCable().path();

export function DeviceCable({ device }: { device: "keypad" | "printer" }) {
  const wire = device + "-wire";
  const shadow = device + "-wire-shadow";
  const root = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = root.current!;
    const path = svg.querySelector<SVGPathElement>("#" + wire)!;
    const hit = svg.querySelector<SVGPathElement>(".cord-hit")!;
    const cable = keypadCable();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    let frame = 0,
      last = 0,
      timer = 0;
    let drag: {
      id: number;
      start: DOMPoint;
      inverse: DOMMatrix;
      moved: boolean;
    } | null = null;

    function paint() {
      const d = cable.path();
      path.setAttribute("d", d);
      hit.setAttribute("d", d);
    }
    function update(now: number) {
      const active = cable.advance((now - last) / 1000);
      last = now;
      paint();
      frame = active ? requestAnimationFrame(update) : 0;
    }
    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = 0;
    }
    function reset() {
      stop();
      const id = drag?.id;
      drag = null;
      if (id !== undefined && hit.hasPointerCapture(id))
        hit.releasePointerCapture(id);
      cable.reset();
      paint();
    }
    function release(tap: boolean) {
      stop();
      cable.release(tap);
      if (reduced.matches) {
        if (!tap) return reset();
        cable.advance(0.055);
        paint();
        timer = window.setTimeout(reset, 140);
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(update);
    }
    function down(e: PointerEvent) {
      if (drag || e.button !== 0 || !e.isPrimary) return;
      // Work in the same coordinates as the plug, including the deck rotation.
      const inverse = svg.getScreenCTM()?.inverse();
      if (!inverse) return;
      stop();
      const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
      hit.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start, inverse, moved: false };
      cable.begin(start.x, start.y);
    }
    function move(e: PointerEvent) {
      if (e.pointerId !== drag?.id) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        drag.inverse,
      );
      const x = p.x - drag.start.x,
        y = p.y - drag.start.y;
      if (!drag.moved && Math.hypot(x, y) < 0.8) return;
      drag.moved = true;
      cable.pull(x, y);
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          paint();
        });
    }
    function up(e: PointerEvent) {
      if (e.pointerId !== drag?.id) return;
      const tap = !drag.moved && e.type === "pointerup";
      drag = null;
      release(tap);
    }
    // The wire itself is the control for both pointer and keyboard users.
    hit.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat && !drag) release(true);
      },
      { signal },
    );
    hit.addEventListener("pointerdown", down, { signal });
    hit.addEventListener("pointermove", move, { signal });
    hit.addEventListener("pointerup", up, { signal });
    hit.addEventListener("pointercancel", up, { signal });
    hit.addEventListener("lostpointercapture", up, { signal });
    window.addEventListener("blur", reset, { signal });
    document.addEventListener("visibilitychange", reset, { signal });
    reduced.addEventListener("change", reset, { signal });
    return () => {
      controller.abort();
      stop();
    };
  }, [wire]);

  return (
    <svg
      ref={root}
      className={device === "keypad" ? "orange-cord" : "printer-cord"}
      viewBox="0 -112 190 138"
      fill="none"
    >
      <defs>
        <path id={wire} d={initial} />
        <filter id={shadow}>
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
      </defs>
      <use
        href={"#" + wire}
        x=".7"
        y="1.55"
        filter={`url(#${shadow})`}
        stroke="#38140054"
        strokeWidth="3.9"
      />
      <use
        href={"#" + wire}
        x=".3"
        y=".68"
        stroke="#45140020"
        strokeWidth="3.65"
      />
      <use href={"#" + wire} stroke="#902805" strokeWidth="3.55" />
      <use
        href={"#" + wire}
        x="-.06"
        y="-.12"
        stroke="#d44209"
        strokeWidth="3.32"
      />
      <use
        href={"#" + wire}
        x="-.22"
        y="-.36"
        stroke="#f45a11"
        strokeWidth="2.64"
      />
      <use
        href={"#" + wire}
        x="-.55"
        y="-.66"
        stroke="#ff7525"
        strokeWidth="1.64"
      />
      <use
        href={"#" + wire}
        x="-.8"
        y="-.93"
        stroke="#ffaf76"
        strokeWidth=".39"
      />
      <path
        d={initial}
        className="cord-hit"
        tabIndex={0}
        role="button"
        aria-label={device === "keypad" ? "Keypad cable" : "Printer cable"}
        stroke="transparent"
        strokeWidth="34"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
