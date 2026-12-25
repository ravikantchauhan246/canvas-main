"use client";
import { Brand } from "@/components/brand";
import { gsap } from "gsap";
import { useState, useRef, type PointerEvent } from "react";
import Image from "next/image";
import { ArrowUpRight, CodeXml, Repeat2 } from "lucide-react";
import { Kicker, Title, Bars, Grip } from "./elements";
function Strata() {
  return (
    <svg
      className="strata"
      aria-hidden
      viewBox="0 0 300 150"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="copper" x1="0" y1="0" x2=".82" y2=".38">
          <stop stopColor="#ff993c" />
          <stop offset=".42" stopColor="#ff4f0a" />
          <stop offset=".75" stopColor="#ffc38b" />
          <stop offset="1" stopColor="#ff5a12" />
        </linearGradient>
      </defs>
      {Array.from({ length: 43 }, (_, i) => {
        const t = i / 42;
        return (
          <path
            key={i}
            stroke="url(#copper)"
            strokeWidth={0.72 + t * 0.38}
            fill="none"
            d={`M-5 ${32 + 64 * t} C64 ${-26 + 200 * t}, 115 ${146 - 190 * t}, 202 ${54 + 46 * t} S315 ${-24 + 196 * t},330 ${20 + 100 * t}`}
          />
        );
      })}
    </svg>
  );
}
export function Profile({
  name,
  location,
}: {
  name: string;
  location: string;
}) {
  const [first, last] = name.split(" ");
  const [back, flip] = useState(false),
    obj = useRef<HTMLDivElement>(null),
    drag = useRef<number | undefined>(undefined),
    moved = useRef(false);
  function pointer(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary) return;
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      drag.current = e.clientX;
      moved.current = false;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (drag.current === undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (e.type !== "pointermove") drag.current = undefined;
      return;
    }
    const dx = e.clientX - drag.current;
    if (e.type === "pointermove") {
      if (Math.abs(dx) > 4) moved.current = true;
      gsap.set(obj.current, {
        rotation: Math.max(-23, Math.min(23, dx / 8)),
        overwrite: true,
      });
    }
    if (["pointerup", "pointercancel"].includes(e.type)) {
      drag.current = undefined;
      gsap.to(obj.current, {
        rotation: 0,
        ease: "elastic.out(1,0.38)",
        duration: 1.35,
        overwrite: true,
      });
    }
  }
  return (
    <section id="about" className="chapter">
      <div className="wrap body-grid">
        <div className="copy">
          <Kicker n="01">Profile</Kicker>
          <Title>About me</Title>
          <p className="lead">
            I’m {first}, a software developer based in{" "}
            <strong>{location}.</strong>
          </p>
          <p className="blurb">
            I specialize in <b>Salesforce</b>. I use Lightning Web Components to
            build interfaces and Apex to handle the business logic behind them.
          </p>
          <p className="blurb">
            My favorite part is finding the step that slows someone down and
            making it simpler.
          </p>
          <a href="#blog" className="linebtn">
            Read my blog <ArrowUpRight />
          </a>
        </div>
        <div className="visual pass-scene">
          <div className="hung">
            <div className="sway" ref={obj}>
              <div className="webbing" aria-hidden="true">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i}>
                    <Brand /> <i>{"///"}</i>
                  </span>
                ))}
              </div>
              <div className="buckle">
                <div />
                <b />
              </div>
              <button
                className="pass"
                aria-label="Flip developer pass"
                title="Flip developer pass"
                aria-pressed={back}
                onPointerDown={pointer}
                onPointerMove={pointer}
                onPointerUp={pointer}
                onPointerCancel={pointer}
                onClick={(e) => {
                  if (!moved.current || e.detail === 0) flip((v) => !v);
                }}
              >
                <div className={"laminate" + (back ? " flipped" : "")}>
                  <div className="face pass-front">
                    <div className="pass-head">
                      <Brand />
                      <span>
                        DEVELOPER
                        <br />
                        PASS
                      </span>
                    </div>
                    <Strata />
                    <div className="id-name">
                      {first}
                      <br />
                      {last}
                      <span>.</span>
                    </div>
                    <div className="id-role">Software Developer</div>
                    <div className="id-bottom">
                      <div>
                        <Bars />
                        <span>
                          RC – 0 1 &nbsp; / &nbsp; P U N E &nbsp; · &nbsp; I N
                        </span>
                      </div>
                      <div className="foil">
                        <CodeXml />
                      </div>
                    </div>
                  </div>
                  <div className="face pass-back">
                    <div className="pass-head">
                      <Brand />
                      <span>
                        PORTFOLIO
                        <br />
                        LINK
                      </span>
                    </div>
                    <Image
                      src="/portfolio-qr.svg"
                      width={222}
                      height={222}
                      unoptimized
                      alt="QR code linking to ravikantchauhan.tech"
                    />
                    <b>ravikantchauhan.tech</b>
                    <small>Scan to open my portfolio</small>
                    <div className="id-bottom">
                      PUNE, INDIA <span>RC / 01</span>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
          <Grip onClick={() => flip(!back)}>
            <Repeat2 />
            {back ? "View front" : "Flip pass"}
          </Grip>
        </div>
      </div>
    </section>
  );
}
