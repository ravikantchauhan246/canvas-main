import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { gsap } from "gsap";
import { useDeskMotion } from "../motion";
import { paperPull, paperPose } from "@/lib/receipt";

type PrintAction = "pull" | "feed" | "reprint";

export function usePaperFeed(
  copy: number,
  next: () => void,
  replay: () => void,
) {
  const engine = useDeskMotion();
  const printer = useRef<HTMLDivElement>(null);
  const tear = useRef<HTMLButtonElement>(null);
  const feed = useRef<HTMLButtonElement>(null);
  const reprint = useRef<HTMLButtonElement>(null);
  const afterCut = useEffectEvent((action: PrintAction) => {
    if (action === "reprint") replay();
    else next();
  });

  useLayoutEffect(() => {
    const root = printer.current!;
    const sheet = root.querySelector<HTMLElement>(".sheet")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    const rest = paperPull(0, 0, 1);
    const bend = { ...rest };
    let drag: {
      id: number;
      x: number;
      y: number;
      width: number;
      grip: number;
    } | null = null;
    let motion: gsap.core.Animation | undefined;
    let printing: Animation | undefined;
    let observer: IntersectionObserver | undefined;

    function draw() {
      const { x, y, feed, angle, cut, side, crease } = paperPose(bend);
      // Convert paper widths to container units without reading layout each frame.
      const width = 80.8;
      const style = sheet.style;
      style.setProperty(
        "--pose",
        `translate(${x * width}cqw, ${y * width}cqw) rotate(${angle}rad) translateY(${feed * width}cqw) skewX(${bend.shear}rad)`,
      );
      style.setProperty("--curl", bend.curl + "deg");
      style.setProperty("--crease", String(crease));
      style.setProperty("--side", String(side));
      style.setProperty("--ridge", 37 + cut * 50 + "%");
      style.opacity = String(
        Math.min(1, Math.max(0, (0.4 - bend.fall) / 0.18)),
      );
    }

    function release() {
      const id = drag?.id;
      drag = null;
      if (id !== undefined && sheet.hasPointerCapture(id))
        sheet.releasePointerCapture(id);
    }

    function reset() {
      observer?.disconnect();
      motion?.kill();
      if (printing) {
        printing.onfinish = null;
        printing.cancel();
        printing = undefined;
      }
      release();
      Object.assign(bend, rest);
      root.dataset.phase = "ready";
      for (const property of [
        "transform",
        "opacity",
        "--pose",
        "--curl",
        "--crease",
        "--side",
        "--ridge",
      ])
        sheet.style.removeProperty(property);
    }

    function print() {
      reset();
      if (!engine || reduced.matches || !sheet.animate) return;
      root.dataset.phase = "printing";
      // The feed is a fixed series of steps. Only the interactive tear
      // needs to calculate a new paper pose on each frame.
      printing = sheet.animate(
        { transform: ["translateY(-102%)", "translateY(0)"] },
        { duration: 1040, easing: "steps(40)" },
      );
      printing.onfinish = reset;
    }

    function detach(action: PrintAction) {
      if (root.dataset.phase === "cutting") return;
      if (!engine || reduced.matches) return afterCut(action);
      // Finish feeding the visible sheet before cutting it. Repeated presses
      // during the feed replace the pending request instead of stacking cuts.
      if (printing) {
        printing.onfinish = () => {
          reset();
          detach(action);
        };
        return;
      }
      release();
      observer?.disconnect();
      motion?.kill();
      root.dataset.phase = "cutting";
      const tearOut = engine.timeline({
        onUpdate: draw,
        onComplete: () => afterCut(action),
      });
      motion = tearOut;
      if (action !== "pull") {
        tearOut.to(bend, {
          tension: 1,
          torque: -1,
          shear: 0,
          curl: 21,
          duration: 0.2,
          ease: "power2.inOut",
        });
      }
      tearOut
        .to(bend, {
          progress: 1,
          curl: 10,
          duration: 0.47 * (1 - bend.progress),
          ease: "none",
        })
        .to(bend, { fall: 0.4, curl: -12, duration: 0.4, ease: "none" });
    }

    function down(event: PointerEvent) {
      if (
        drag ||
        !event.isPrimary ||
        event.button !== 0 ||
        root.dataset.phase === "cutting"
      )
        return;
      const target = event.target as Element;
      if (
        target.closest("a") ||
        (event.pointerType === "touch" && !target.closest(".paper-footer"))
      )
        return;
      reset();
      sheet.setPointerCapture(event.pointerId);
      const rect = sheet.getBoundingClientRect();
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        width: root.offsetWidth,
        grip: (event.clientX - rect.left) / rect.width,
      };
      root.dataset.phase = "pulling";
    }

    function move(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      const { x, y, width, grip } = drag;
      const pull = paperPull(event.clientX - x, event.clientY - y, width, grip);
      // Once a tooth has cut through, backing up cannot fuse the fibres or
      // switch sides. Pointer cancellation still aborts the whole gesture.
      if (bend.progress > 0) {
        bend.progress = Math.max(bend.progress, pull.progress);
      } else {
        Object.assign(bend, pull);
      }
      root.dataset.phase = bend.tension === 1 ? "release" : "pulling";
      if (engine && !reduced.matches) draw();
    }

    function up(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      if (event.type === "pointerup" && root.dataset.phase === "release")
        return detach("pull");
      release();
      root.dataset.phase = "ready";
      if (!engine || reduced.matches || bend.progress > 0) return reset();
      motion = engine.to(bend, {
        ...rest,
        duration: 0.72,
        ease: "elastic.out(1,0.38)",
        onUpdate: draw,
        onComplete: reset,
      });
    }

    if (copy === 1 && !reduced.matches && engine === undefined) {
      sheet.style.transform = "translateY(-102%)";
    } else if (
      engine &&
      copy === 1 &&
      !reduced.matches &&
      "IntersectionObserver" in window
    ) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.18) print();
        },
        { threshold: 0.18 },
      );
      sheet.style.transform = "translateY(-102%)";
      observer.observe(root);
    } else {
      print();
    }

    sheet.addEventListener("pointerdown", down, { signal });
    sheet.addEventListener("pointermove", move, { signal });
    sheet.addEventListener("pointerup", up, { signal });
    sheet.addEventListener("pointercancel", up, { signal });
    sheet.addEventListener("lostpointercapture", up, { signal });
    sheet.addEventListener("focusin", reset, { signal });
    tear.current!.addEventListener("click", () => detach("feed"), { signal });
    feed.current!.addEventListener("click", () => detach("feed"), { signal });
    reprint.current!.addEventListener("click", () => detach("reprint"), {
      signal,
    });
    window.addEventListener("blur", reset, { signal });
    reduced.addEventListener("change", reset, { signal });
    return () => {
      controller.abort();
      reset();
    };
  }, [copy, engine]);
  return { printer, tear, feed, reprint };
}
