"use client";
import { Orbit } from "@/app/blog/feedback";
import { Brand } from "@/components/brand";
import { Ribbon, useLanyard } from "./lanyard";
import { useState } from "react";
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
  const [back, flip] = useState(false);
  const { root, dragged } = useLanyard();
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
            Read my blog <ArrowUpRight /> <Orbit />
          </a>
        </div>
        <div className="visual pass-scene">
          <div className="hung" ref={root}>
            <Ribbon />
            <div className="sway">
              <div className="buckle">
                <div />
                <b />
              </div>
              <button
                className="pass"
                title="Drag to stretch the strap or tap to flip"
                aria-pressed={back}
                onClick={(e) => {
                  if (!dragged.current || e.detail === 0) flip((v) => !v);
                }}
              >
                <span className="visually-hidden">
                  Flip developer pass for {name}
                  {back ? ", portfolio link ravikantchauhan.tech" : ""}
                </span>
                <div
                  aria-hidden="true"
                  className={"laminate" + (back ? " flipped" : "")}
                >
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
                      draggable={false}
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
            {back ? "View front" : "Drag to swing · Tap to flip"}
          </Grip>
        </div>
      </div>
    </section>
  );
}
