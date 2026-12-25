"use client";
import { Brand } from "@/components/brand";
import { gsap } from "gsap";
import { type KeyboardEvent, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CodeXml,
  Zap,
  Database,
  MousePointerClick,
} from "lucide-react";
import { Kicker, Title } from "./elements";
import { skills } from "@/data/skills";
function CapIcon({ name }: { name: string }) {
  if (name === "Apex") return <CodeXml />;
  if (name === "LWC") return <Zap fill="currentColor" />;
  if (name === "React")
    return (
      <svg viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="2.7" fill="currentColor" />
        {[0, 60, 120].map((a) => (
          <ellipse
            key={a}
            cx="16"
            cy="16"
            rx="15"
            ry="5.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            transform={"rotate(" + a + " 16 16)"}
          />
        ))}
      </svg>
    );
  if (name === "Next.js") return <b className="nx">N</b>;
  if (name === "TypeScript") return <b className="ts">TS</b>;
  if (name === "Node.js")
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M16 2 29 9V23L16 30 3 23V9Z" />
        <text
          x="16"
          y="20.5"
          textAnchor="middle"
          fontSize="12"
          fill="currentColor"
          stroke="none"
          fontWeight="800"
        >
          JS
        </text>
      </svg>
    );
  if (name === "Postgres") return <Database />;
  if (name === "Docker")
    return (
      <svg viewBox="0 0 34 30" fill="currentColor">
        <path d="M1 15h22q4-1 3-2Q24 11 26 7q4 3 4 6h4q-2 4-6 4Q24 27 13 27T1 15" />
        {[1, 6, 11, 16, 21].map((x) => (
          <rect key={x} x={x} y="10" width="4" height="4" />
        ))}
        <path d="M6 5h4v4H6zm5 0h4v4h-4zm0-5h4v4h-4zm5 5h4v4h-4z" />
      </svg>
    );
  if (name === "Java")
    return (
      <svg
        viewBox="0 0 28 32"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      >
        <path d="M12 13C4 8 20 5 15 1M16 15c-6-5 5-8 5-8M4 16q8 4 16 0l-2 9q-6 3-12 0zM20 18q9-2 4 4l-5 2M2 28q9 4 21 0" />
      </svg>
    );
  if (name === "C++")
    return (
      <b className="cpp">
        C<span>++</span>
      </b>
    );
  return name === "Previous" ? <ArrowLeft /> : <ArrowRight />;
}
function Cord() {
  return (
    <svg
      className="orange-cord"
      viewBox="0 0 520 252"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="endcap">
          <stop stopColor="#161310" />
          <stop offset=".2" stopColor="#605d56" />
          <stop offset=".55" stopColor="#292824" />
          <stop offset="1" stopColor="#16130f" />
        </linearGradient>
      </defs>
      {[false, true].map((small) => (
        <g key={String(small)} className={small ? "cord-small" : "cord-large"}>
          {(
            [
              [16, "#8f2e0d", 0],
              [15, "#b93708", -1],
              [14, "#d83d07", -1.4],
              [11, "#ed4c0b", -2.8],
              [7, "#fe6011", -4],
              [3, "#ff894c", -4.7],
            ] as const
          ).map(([w, c, y]) => (
            <path
              key={w}
              stroke={c}
              transform={"translate(0," + y + ")"}
              strokeWidth={w}
              d={
                small
                  ? "M30 246 C30 165 50 133 126 139 C263 146 296 221 510 94 C655 -45 677 62 848 18"
                  : "M30 239 C28 180 35 124 143 127 C267 132 303 196 394 144 C449 114 410 60 384 -20 S280 -313 424 -416"
              }
              fill="none"
            />
          ))}
        </g>
      ))}
      <path d="M19 213h22v14h6v25H13v-25h6Z" fill="url(#endcap)" />
      {[215, 219, 223, 232, 236].map((y) => (
        <path
          d={"M" + (y > 225 ? 13 : 19) + " " + y + "h" + (y > 225 ? 34 : 22)}
          stroke="#12110f"
          strokeWidth="2"
          key={y}
        />
      ))}
    </svg>
  );
}
const count = skills.length;
const names = [...skills.map((skill) => skill.name), "Previous", "Next"];
export function Skills() {
  const [selected, choose] = useState(0),
    [delta, dial] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const skill = skills[selected];
  function press(i: number) {
    const step = i < count ? i - selected : i === count ? -1 : 1;
    const next = (selected + step + count) % count;
    const cap = grid.current?.querySelectorAll(".cap")[i];
    if (cap && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo(
        cap,
        { yPercent: 8 },
        {
          yPercent: 0,
          duration: 0.38,
          ease: "back.out(2)",
          overwrite: true,
          clearProps: "transform",
        },
      );
    dial((s) => s + step * 27);
    choose(next);
  }
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = (selected + (e.key === "ArrowLeft" ? -1 : 1) + count) % count;
    press(next);
    grid.current
      ?.querySelectorAll<HTMLButtonElement>(".key")
      [next].focus({ preventScroll: true });
  }
  return (
    <section className="chapter" id="skills">
      <div className="wrap body-grid">
        <div className="copy">
          <Kicker n="03">Toolkit</Kicker>
          <Title>Skills</Title>
          <div key={skill.name} className="skill-info" aria-live="polite">
            <p className="token">{skill.category}</p>
            <h3>{skill.name}</h3>
            <p className="blurb">{skill.description}</p>
          </div>
          <span className="cue">
            <MousePointerClick />
            Press a key to explore
          </span>
        </div>
        <div className="visual keys-scene">
          <div className="device">
            <Cord />
            <div className="deck">
              <div className="base-edge" />
              <div className="deck-frame">
                <div className="deck-header">
                  <div className="brandline">
                    <Brand />
                    <div className="mini-stripes" />{" "}
                    <span>
                      KEYPAD
                      <br />
                      RC–10
                    </span>
                  </div>
                  <div className="key-screen">
                    <small>{String(selected + 1).padStart(2, "0")}</small>
                    <span>{skill.name}</span>
                  </div>
                  <div className="leds">
                    <i />
                    <i />
                    <i />
                  </div>
                  <button
                    title="Next skill"
                    aria-label="Turn dial to next skill"
                    onClick={() => press(count + 1)}
                    className="dial"
                  >
                    <i style={{ transform: "rotate(" + delta + "deg)" }} />
                  </button>
                </div>
                <div
                  className="keygrid"
                  role="group"
                  aria-label="Skill keys"
                  ref={grid}
                  onKeyDown={navigate}
                >
                  {names.map((name, i) => (
                    <button
                      key={name}
                      aria-label={name}
                      onClick={() => press(i)}
                      aria-pressed={i < count ? selected === i : undefined}
                      className={
                        "key " +
                        (name === "Apex" || name === "LWC"
                          ? "tangerine"
                          : i >= count
                            ? "graphite"
                            : "ivory")
                      }
                    >
                      <div className="cap">
                        <div className="cap-top">
                          <CapIcon name={name} />
                          {i < count && <span>{name}</span>}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="deck-footer">
                  <span>RC / 10</span>
                  <div className="vents" />
                  <span>R. CHAUHAN</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
