"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { gsap } from "gsap";
import printer from "../../public/printer/housing.webp";
import keypad from "../../public/keypad/case.webp";
import typewriter from "../../public/typewriter/typewriter.webp";

// These are the same hashed assets as the CSS backgrounds. Decode the large
// images asynchronously while the section is still outside the viewport.
const backgrounds: Record<string, string> = {
  work: printer.src,
  skills: keypad.src,
  contact: typewriter.src,
};

// The hero and the pass use their own physics. Only the later sections need
// GSAP. Undefined means pending, null means controls should use instant actions.
type Engine = typeof gsap | undefined | null;
const MotionContext = createContext<Engine>(undefined);
export const useDeskMotion = () => useContext(MotionContext);

export function Motion({ children }: { children: ReactNode }) {
  const [engine, setEngine] = useState<Engine>();
  useEffect(() => {
    let active = true;
    let requested = false;
    function prepare() {
      if (requested) return;
      requested = true;
      import("gsap").then(
        ({ gsap }) => {
          if (active) setEngine(() => gsap);
        },
        () => {
          if (active) setEngine(null);
        },
      );
    }
    // Give the printer and controls an idle opportunity to load before the
    // first scroll. A jump to a section still starts the import immediately.
    const idle = window.requestIdleCallback?.(prepare, { timeout: 1200 });
    // CSS backgrounds have no native lazy loading. Start them about a screen
    // ahead, independently of the entrance effects and reduced-motion setting.
    const ahead = Math.min(1100, Math.round(innerHeight * 0.95));
    const artwork = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          prepare();
          const url = backgrounds[target.id];
          if (url) {
            const image = new Image();
            image.src = url;
            void image.decode().catch(() => {});
          }
          target.setAttribute("data-artwork", "");
          artwork.unobserve(target);
        }
      },
      { rootMargin: `${ahead}px 0px` },
    );
    document
      .querySelectorAll("#work, #skills, #blog, #contact")
      .forEach((section) => {
        artwork.observe(section);
      });

    return () => {
      active = false;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      artwork.disconnect();
    };
  }, []);

  useEffect(() => {
    const mobile = matchMedia("(max-width: 840px) and (pointer: coarse)");
    let stop: (() => void) | undefined;
    function sync() {
      stop?.();
      if (!mobile.matches) return;
      // Some mobile browsers resize even 100svh as their toolbars slide.
      // Keep the initial CSS height until rotation or a window width change.
      const main = document.getElementById("main")!;
      const probe = document.createElement("div");
      probe.style.cssText =
        "position:fixed;inset:0 0 auto;height:100svh;visibility:hidden";
      main.append(probe);
      let previousWidth = 0;
      const observer = new ResizeObserver(([{ contentRect }]) => {
        const { width, height } = contentRect;
        if (!height || width === previousWidth) return;
        previousWidth = width;
        main.style.setProperty("--mobile-height", `${height}px`);
      });
      observer.observe(probe);
      stop = () => {
        observer.disconnect();
        probe.remove();
        main.style.removeProperty("--mobile-height");
      };
    }
    sync();
    mobile.addEventListener("change", sync);
    return () => {
      mobile.removeEventListener("change", sync);
      stop?.();
    };
  }, []);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !Element.prototype.animate) return;

    // One-shot transforms can run on the compositor. Don't read computed
    // styles or wait for the interactive GSAP controls to be downloaded.
    const entrances = new Map<Element, Animation[]>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          entrances.get(target)?.forEach((animation) => animation.play());
        }
      },
      { rootMargin: `0px 0px -${Math.round(innerHeight * 0.14)}px` },
    );
    function enter(
      selector: string,
      offset: string,
      duration: number,
      easing: string,
      child?: string,
      stagger = 0,
    ) {
      const trigger = document.querySelector(selector);
      if (!trigger) return;
      const targets = child ? trigger.querySelectorAll(child) : [trigger];
      const group = Array.from(targets, (element, i) => {
        const animation = element.animate(
          { transform: [`translateY(${offset})`, "translateY(0)"] },
          { duration, easing, delay: stagger * i, fill: "backwards" },
        );
        animation.pause();
        return animation;
      });
      entrances.set(trigger, group);
      observer.observe(trigger);
    }
    const easeOut = "cubic-bezier(0.165, 0.84, 0.44, 1)";
    enter(".device", "35px", 860, easeOut);
    enter(".keygrid", "8%", 350, "cubic-bezier(.333,1.833,.667,1)", ".cap", 36);
    enter(".disk", "48px", 870, "cubic-bezier(.333,1.383,.667,1)");
    enter(".typewriter", "52px", 650, easeOut, ".letter-feed");

    function stop() {
      observer.disconnect();
      entrances.forEach((group) =>
        group.forEach((animation) => animation.cancel()),
      );
      entrances.clear();
    }
    reduced.addEventListener("change", stop, { once: true });
    return () => {
      reduced.removeEventListener("change", stop);
      stop();
    };
  }, []);

  return <MotionContext value={engine}>{children}</MotionContext>;
}
