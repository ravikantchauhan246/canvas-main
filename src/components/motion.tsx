"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (!window.scrollY && !location.hash) {
        gsap.from(".hero-copy > *, .hero-base", {
          y: 18,
          opacity: 0.15,
          stagger: 0.065,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "opacity,transform",
        });
      }

      // Trigger each object independently so a phone visitor can read the copy
      // before scrolling far enough to see the object.
      const enter = (trigger: string | Element) => ({
        trigger,
        start: "top 86%",
        once: true,
      });
      gsap.utils.toArray<HTMLElement>(".chapter .copy").forEach((copy) => {
        gsap.from(copy.children, {
          opacity: 0.3,
          y: 16,
          stagger: 0.055,
          duration: 0.63,
          ease: "power3.out",
          clearProps: "opacity,transform",
          scrollTrigger: enter(copy),
        });
      });
      gsap.from(".hung", {
        rotation: -12,
        yPercent: -13,
        duration: 1.45,
        ease: "elastic.out(1,.42)",
        clearProps: "transform",
        scrollTrigger: enter(".hung"),
      });
      gsap.from(".sheet", {
        yPercent: -101,
        duration: 1.05,
        ease: "steps(36)",
        clearProps: "transform",
        scrollTrigger: enter(".printer"),
      });
      gsap.from(".device", {
        y: 35,
        rotation: -5,
        duration: 0.86,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: enter(".device"),
      });
      gsap.from(".cap", {
        yPercent: 8,
        stagger: 0.036,
        duration: 0.35,
        ease: "back.out(2.5)",
        clearProps: "transform",
        scrollTrigger: enter(".keygrid"),
      });
      gsap.from(".disk", {
        y: 48,
        rotation: 16,
        duration: 0.87,
        ease: "back.out(1.15)",
        clearProps: "transform",
        scrollTrigger: enter(".disk"),
      });
      gsap.from(".plane", {
        x: -120,
        y: 48,
        rotation: 21,
        opacity: 0,
        duration: 1.05,
        ease: "power3.out",
        clearProps: "opacity,transform",
        scrollTrigger: enter(".flight"),
      });
      gsap.from("#contact form", {
        opacity: 0.35,
        y: 10,
        duration: 0.5,
        clearProps: "opacity,transform",
        scrollTrigger: enter("#contact form"),
      });
    });
    return () => media.revert();
  }, []);

  return null;
}
