"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

export function Motion() {
  useEffect(() => {
    // CSS backgrounds have no native lazy loading. Start them about a screen
    // ahead, independently of the entrance effects and reduced-motion setting.
    const ahead = Math.min(900, Math.round(innerHeight * 0.75));
    const artwork = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute("data-artwork", "");
          artwork.unobserve(target);
        }
      },
      { rootMargin: `${ahead}px 0px` },
    );
    document.querySelectorAll("#work, #skills, #contact").forEach((section) => {
      artwork.observe(section);
    });

    const media = gsap.matchMedia();
    media.add("(max-width: 840px) and (pointer: coarse)", () => {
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
      return () => {
        observer.disconnect();
        probe.remove();
        main.style.removeProperty("--mobile-height");
      };
    });
    media.add("(prefers-reduced-motion: no-preference)", () => {
      // Keep text in place during native scrolling. The objects only need
      // one entrance, even when the mobile browser toolbar changes height.
      const entrances = new Map<Element, gsap.core.Tween>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            entrances.get(entry.target)?.play();
            entrances.delete(entry.target);
          }
        },
        { rootMargin: `0px 0px -${Math.round(innerHeight * 0.14)}px` },
      );
      function enter(trigger: string, target: string, vars: gsap.TweenVars) {
        const element = document.querySelector(trigger);
        if (!element) return;
        entrances.set(element, gsap.from(target, { ...vars, paused: true }));
        observer.observe(element);
      }
      enter(".device", ".device", {
        y: 35,
        duration: 0.86,
        ease: "power3.out",
        clearProps: "transform",
      });
      enter(".keygrid", ".cap", {
        yPercent: 8,
        stagger: 0.036,
        duration: 0.35,
        ease: "back.out(2.5)",
        clearProps: "transform",
      });
      enter(".disk", ".disk", {
        y: 48,
        duration: 0.87,
        ease: "back.out(1.15)",
        clearProps: "transform",
      });
      enter(".typewriter", ".letter-feed", {
        y: 52,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform",
      });
      return () => observer.disconnect();
    });
    return () => {
      artwork.disconnect();
      media.revert();
    };
  }, []);

  return null;
}
