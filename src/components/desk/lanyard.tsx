import { useEffect, useRef } from "react";
import { Brand } from "../brand";
import { height, lanyard } from "@/lib/lanyard";

type Lanyard = ReturnType<typeof lanyard>;
type Pose = ReturnType<Lanyard["pose"]>;
const initial = lanyard({ drop: 2.6, left: 1, right: 1, down: 1 }).pose();

// Keep the stitching, highlights and printed marks on a single curved ribbon.
function curve({ ax, ay, mx, my, bx, by }: Pose) {
  return `M${ax * 1000} ${ay * 1000} Q${mx * 1000} ${my * 1000} ${bx * 1000} ${by * 1000}`;
}

function mark({ ax, ay, mx, my, bx, by, stretch }: Pose, index: number) {
  const length = Math.hypot(bx - ax, by - ay);
  const u = ((0.11 + index * 0.28) * stretch) / length;
  if (u > 1.1) return "scale(0)";
  const t = 1 - u;
  const x = u * u * ax + 2 * t * u * mx + t * t * bx;
  const y = u * u * ay + 2 * t * u * my + t * t * by;
  const tilt = Math.atan2(
    u * (ax - mx) + t * (mx - bx),
    u * (my - ay) + t * (by - my),
  );
  // atan2 can differ in the last decimal between server and browser.
  const degrees = ((tilt * 180) / Math.PI).toFixed(4);
  return `translate(${1000 * x} ${1000 * y}) rotate(${degrees}) scale(1 ${Math.min(1.45, stretch)})`;
}

export function Ribbon() {
  // Same origin as the pass, with 1000 units per card width. Include the
  // anchor and the full drag range so a mobile repaint never clips the path.
  return (
    <svg
      className="webbing"
      viewBox="-1750 -2820 3500 3525"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="weave"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0L12 12" stroke="#672008" strokeWidth="3" opacity=".35" />
          <path d="M0 12L12 0" stroke="#ffc588" strokeWidth="3" opacity=".5" />
        </pattern>
        <path id="strap" d={curve(initial)} />
      </defs>
      <use href="#strap" x="10" y="13" stroke="#58210818" strokeWidth="185" />
      <use href="#strap" stroke="#8c2c05" strokeWidth="165" />
      <use href="#strap" stroke="#d64108" strokeWidth="158" />
      <use href="#strap" stroke="#ff842f" strokeWidth="145" />
      <use
        href="#strap"
        stroke="#952506"
        strokeWidth="133"
        strokeDasharray="8 6"
      />
      <use href="#strap" stroke="#f85a11" strokeWidth="127" />
      <use href="#strap" stroke="url(#weave)" strokeWidth="162" />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} className="strap-mark" transform={mark(initial, i)}>
          <path
            d="M-44 -108l23 -56m9 56 23 -56m9 56 23 -56"
            stroke="currentColor"
            strokeWidth="14"
          />
          <g transform="scale(1.68) translate(-31 -17.5)">
            <Brand />
          </g>
        </g>
      ))}
      <use
        className="strap-hit"
        href="#strap"
        stroke="transparent"
        strokeWidth="165"
      />
    </svg>
  );
}

export function useLanyard() {
  const root = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const box = root.current!;
    const section = box.closest("section")!;
    const card = box.querySelector<HTMLElement>(".sway")!;
    const pass = box.querySelector<HTMLElement>(".pass")!;
    const buckle = box.querySelector<HTMLElement>(".buckle")!;
    const strap = box.querySelector<SVGPathElement>("#strap")!;
    const webbing = box.querySelector<SVGSVGElement>(".webbing")!;
    const marks = box.querySelectorAll(".strap-mark");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    let physics: Lanyard;
    let bouncing = false;
    let width = 0,
      frame = 0,
      previous = 0;
    let pointer: { id: number; x: number; y: number; capture: Element } | null =
      null;

    function paint() {
      const p = physics.pose();
      card.style.transform = `translate3d(${p.cx * 100}%,${(p.cy / height) * 100}%,0) rotate(${p.rotation}rad)`;
      if (bouncing) {
        // The introductory spring only moves vertically. Keep the woven SVG
        // intact instead of repainting its path and nine marks every frame.
        webbing.style.transform = `scaleY(${p.stretch})`;
        return;
      }
      pass.style.transform =
        Math.abs(p.twist) > 0.0005 && !reduced.matches
          ? `rotateY(${p.twist}rad)`
          : "";
      buckle.style.transform = `rotate(${p.hinge}rad)`;
      strap.setAttribute("d", curve(p));
      marks.forEach((el, i) => {
        const transform = mark(p, i);
        if (el.getAttribute("transform") !== transform)
          el.setAttribute("transform", transform);
      });
    }
    function update(now: number) {
      const moving = physics.advance((now - previous) / 1000);
      previous = now;
      paint();
      frame = moving ? requestAnimationFrame(update) : 0;
      if (!moving && !pointer) {
        stopBounce();
        delete box.dataset.moving;
      }
    }
    function stopBounce() {
      if (!bouncing) return;
      bouncing = false;
      webbing.style.transform = "";
      webbing.style.willChange = "";
    }
    function play() {
      if (frame) return;
      box.dataset.moving = "";
      previous = performance.now();
      frame = requestAnimationFrame(update);
    }
    function reset() {
      cancelAnimationFrame(frame);
      stopBounce();
      frame = 0;
      delete box.dataset.moving;
      if (pointer) {
        const { capture, id } = pointer;
        pointer = null;
        if (capture.hasPointerCapture(id)) capture.releasePointerCapture(id);
      }
      const r = box.getBoundingClientRect(),
        s = section.getBoundingClientRect();
      width = r.width;
      if (!width) return;
      const cy = r.top + r.height / 2;
      // Pin the top just outside the section and leave room for the return arc.
      physics = lanyard({
        drop: (cy - s.top) / width + 0.12,
        left: Math.min(1.12, (r.left - s.left) / width - 0.05),
        right: Math.min(1.12, (s.right - r.right) / width - 0.05),
        down: Math.min(0.64, (s.bottom - r.bottom) / width - 0.065),
      });
      paint();
    }
    function down(e: PointerEvent) {
      if (pointer || !width || !e.isPrimary || e.button !== 0) return;
      intro.disconnect();
      if (bouncing) {
        stopBounce();
        paint();
      }
      const target = e.target as Element;
      const capture = target.closest(".pass") || box;
      capture.setPointerCapture(e.pointerId);
      pointer = { x: e.clientX, y: e.clientY, id: e.pointerId, capture };
      dragged.current = false;
      const r = card.getBoundingClientRect();
      physics.begin(
        (e.clientX - r.x - r.width / 2) / width,
        (e.clientY - r.y - r.height / 2) / width,
        e.timeStamp / 1000,
      );
    }
    function move(e: PointerEvent) {
      if (pointer?.id !== e.pointerId) return;
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      dragged.current = true;
      physics.pull(dx / width, dy / width, e.timeStamp / 1000);
      if (reduced.matches) {
        box.dataset.moving = "";
        paint();
      } else play();
    }
    function end(e: PointerEvent) {
      if (pointer?.id !== e.pointerId) return;
      pointer = null;
      if (reduced.matches) return reset();
      physics.release(e.timeStamp / 1000, e.type !== "pointerup");
      play();
    }
    const intro = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !width) return;
      intro.disconnect();
      if (reduced.matches || pointer) return;
      const { y, height } = webbing.viewBox.baseVal;
      const anchor = (physics.pose().ay * 1000 - y) / height;
      webbing.style.transformOrigin = `50% ${anchor * 100}%`;
      webbing.style.willChange = "transform";
      bouncing = true;
      physics.begin(0, 0, 0);
      physics.pull(0, -0.16, 0.1);
      physics.release(0.1, true);
      play();
    });
    const resize = new ResizeObserver(reset);
    reset();
    resize.observe(box);
    resize.observe(section);
    intro.observe(box);
    box.addEventListener("pointerdown", down, { signal });
    box.addEventListener("pointermove", move, { signal });
    box.addEventListener("pointerup", end, { signal });
    box.addEventListener("pointercancel", end, { signal });
    box.addEventListener("lostpointercapture", end, { signal });
    window.addEventListener("blur", reset, { signal });
    document.addEventListener("visibilitychange", reset, { signal });
    reduced.addEventListener("change", reset, { signal });
    return () => {
      controller.abort();
      stopBounce();
      cancelAnimationFrame(frame);
      resize.disconnect();
      intro.disconnect();
    };
  }, []);
  return { root, dragged };
}
