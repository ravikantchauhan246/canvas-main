import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { paperPull } from "@/lib/receipt";

export function usePaperFeed(copy: number, next: () => void) {
  const printer = useRef<HTMLDivElement>(null);
  const tear = useRef<HTMLButtonElement>(null);
  const advance = useEffectEvent(next);

  useLayoutEffect(() => {
    const root = printer.current!;
    const sheet = root.querySelector<HTMLElement>(".sheet")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;
    const bend = { feed: 0, shear: 0, curl: 0 };
    let drag: {
      id: number;
      x: number;
      y: number;
      width: number;
      angle: number;
    } | null = null;
    let motion: gsap.core.Tween | undefined;
    let observer: IntersectionObserver | undefined;

    function draw() {
      sheet.style.setProperty("--extra", bend.feed + "cqw");
      sheet.style.setProperty("--lean", bend.shear + "deg");
      sheet.style.setProperty("--curl", bend.curl + "deg");
      sheet.style.setProperty("--shade", String(Math.abs(bend.curl) / 100));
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
      release();
      bend.feed = bend.shear = bend.curl = 0;
      root.dataset.phase = "ready";
      gsap.set(sheet, {
        clearProps: "transform,opacity,--extra,--lean,--curl,--shade",
      });
    }

    function print() {
      reset();
      if (reduced.matches) return;
      root.dataset.phase = "printing";
      motion = gsap.fromTo(
        sheet,
        { yPercent: -102 },
        {
          yPercent: 0,
          duration: 1.04,
          ease: "steps(40)",
          onComplete: reset,
        },
      );
    }

    function detach() {
      if (root.dataset.phase === "cutting") return;
      if (reduced.matches) return advance();
      if (root.dataset.phase === "printing") reset();
      release();
      observer?.disconnect();
      motion?.kill();
      root.dataset.phase = "cutting";
      // Pivot away from one last point on the serrated edge, then drop.
      const direction = bend.shear < 0 ? -1 : 1;
      motion = gsap.to(sheet, {
        keyframes: [
          {
            xPercent: 2 * direction,
            yPercent: 9,
            rotation: -6 * direction,
            duration: 0.13,
            ease: "power2.out",
          },
          {
            xPercent: 16 * direction,
            yPercent: 58,
            rotation: -15 * direction,
            opacity: 0,
            duration: 0.32,
            ease: "power2.in",
          },
        ],
        onComplete: advance,
      });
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
      const matrix = new DOMMatrix(getComputedStyle(root).transform);
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        width: root.offsetWidth,
        angle: Math.atan2(matrix.b, matrix.a),
      };
      root.dataset.phase = "pulling";
    }

    function move(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      const { x, y, width, angle } = drag;
      const pull = paperPull(
        event.clientX - x,
        event.clientY - y,
        width,
        angle,
      );
      root.dataset.phase = pull.ready ? "release" : "pulling";
      if (reduced.matches) return;
      bend.feed = pull.feed;
      bend.shear = pull.shear;
      bend.curl = pull.curl;
      draw();
    }

    function up(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      if (event.type === "pointerup" && root.dataset.phase === "release")
        return detach();
      release();
      root.dataset.phase = "ready";
      if (reduced.matches) return reset();
      motion = gsap.to(bend, {
        feed: 0,
        shear: 0,
        curl: 0,
        duration: 0.72,
        ease: "elastic.out(1,0.38)",
        onUpdate: draw,
        onComplete: reset,
      });
    }

    if (copy === 1 && !reduced.matches && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.18) print();
        },
        { threshold: 0.18 },
      );
      gsap.set(sheet, { yPercent: -102 });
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
    tear.current!.addEventListener("click", detach, { signal });
    window.addEventListener("blur", reset, { signal });
    reduced.addEventListener("change", reset, { signal });
    return () => {
      controller.abort();
      reset();
    };
  }, [copy]);
  return { printer, tear };
}
