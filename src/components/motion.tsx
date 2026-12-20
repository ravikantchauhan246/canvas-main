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
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0.35,
          duration: 0.7,
          ease: "power3.out",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: el, start: "top 95%", once: true },
        });
      });
      gsap.to(".sculpture", {
        yPercent: 9,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    });
    return () => media.revert();
  }, []);
  return null;
}
