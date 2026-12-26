"use client";
import { Brand } from "@/components/brand";
import { useDeskMotion } from "../motion";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CodeXml,
  Zap,
  Cloud,
  GitBranch,
  Terminal,
  Server,
  Globe,
  Layers,
  Braces,
  Database,
  MousePointerClick,
} from "lucide-react";
import { Kicker, Title } from "./elements";
import { bankSize, indexText, keyText, type Skill } from "@/lib/portfolio";
import { dialIndex, stepsTo } from "@/lib/rotary";
import { DeviceCable } from "./device-cable";
import { SkillDial } from "./skill-dial";
export function CapIcon({ name, label }: { name: string; label: string }) {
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
  const Icon = {
    Cloud,
    Git: GitBranch,
    Terminal,
    Server,
    Globe,
    Layers,
    Braces,
  }[name];
  return Icon ? <Icon /> : <b>{label.slice(0, 2).toUpperCase()}</b>;
}

export function Skills({
  skills,
  initial = 0,
}: {
  skills: Skill[];
  initial?: number;
}) {
  if (!skills.length)
    return (
      <section className="chapter" id="skills">
        <div className="wrap copy">
          <Kicker n="03">Toolkit</Kicker>
          <Title>Skills</Title>
          <p className="blurb">Skills are being updated.</p>
        </div>
      </section>
    );
  return <Keypad skills={skills} initial={initial} />;
}

function Keypad({ skills, initial }: { skills: Skill[]; initial: number }) {
  const count = skills.length;
  // Keep complete turns so crossing between the last and first skills never
  // makes the indicator spin backwards.
  const [position, setPosition] = useState(initial);
  const selected = dialIndex(position, count);
  const gsap = useDeskMotion();
  const grid = useRef<HTMLDivElement>(null);
  const skill = skills[selected];
  const bank = Math.floor(selected / bankSize);
  const first = bank * bankSize;
  const banks = Math.ceil(count / bankSize);
  const previousBank = useRef(bank);
  useEffect(() => {
    if (previousBank.current === bank) return;
    previousBank.current = bank;
    if (
      !gsap ||
      !grid.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const wave = gsap.fromTo(
      grid.current.querySelectorAll(".key[aria-pressed] .cap"),
      { yPercent: 6 },
      {
        yPercent: 0,
        duration: 0.26,
        stagger: 0.022,
        overwrite: true,
        ease: "back.out(2)",
        clearProps: "transform",
      },
    );
    return () => {
      wave.revert();
    };
  }, [bank, gsap]);
  const pendingFocus = useRef(false);
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    grid.current
      ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }, [selected]);
  function turn(steps: number) {
    setPosition((current) => current + steps);
  }
  function press(i: number, slot: number) {
    turn(i < count ? stepsTo(position, i, count) : i === count ? -1 : 1);
    const cap = grid.current?.querySelectorAll(".cap")[slot];
    if (cap && gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo(
        cap,
        { yPercent: 6 },
        {
          yPercent: 0,
          duration: 0.38,
          ease: "back.out(2)",
          overwrite: true,
          clearProps: "transform",
        },
      );
  }
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = dialIndex(position + (e.key === "ArrowLeft" ? -1 : 1), count);
    pendingFocus.current = true;
    press(next, next % bankSize);
  }
  return (
    <section className="chapter" id="skills">
      <div className="wrap body-grid">
        <div className="copy">
          <Kicker n="03">Toolkit</Kicker>
          <Title>Skills</Title>
          {/* Reserve the height of the longest published text so the keypad
              stays under the pointer when a skill or bank changes. */}
          <div className="skill-stack" aria-live="polite">
            {skills.map((entry, i) => (
              <div
                key={i}
                className={i === selected ? "skill-info" : "skill-measure"}
                aria-hidden={i !== selected}
              >
                <p className="token">{entry.category}</p>
                <h3>{entry.name}</h3>
                <p className="blurb">{entry.description}</p>
              </div>
            ))}
          </div>
          {banks > 1 && (
            <div
              className="bank-select"
              role="group"
              aria-label="Keyboard banks"
            >
              <button
                type="button"
                aria-label="Previous bank"
                onClick={() =>
                  turn(
                    stepsTo(
                      position,
                      ((bank + banks - 1) % banks) * bankSize,
                      count,
                    ),
                  )
                }
              >
                <ArrowLeft />
              </button>
              <span>
                Bank {indexText(bank + 1)} / {indexText(banks)}
              </span>
              <button
                type="button"
                aria-label="Next bank"
                onClick={() =>
                  turn(
                    stepsTo(position, ((bank + 1) % banks) * bankSize, count),
                  )
                }
              >
                <ArrowRight />
              </button>
            </div>
          )}
          <span className="cue">
            <MousePointerClick />
            Turn the dial or press a key
          </span>
        </div>
        <div className="visual keys-scene">
          <div className="device">
            <DeviceCable device="keypad" />
            <div className="deck">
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
                  <span>{keyText(skill)}</span>
                </div>
                <i className="keypad-led" aria-hidden="true" />
                <SkillDial skills={skills} position={position} turn={turn} />
              </div>
              <div
                className="keygrid"
                role="group"
                aria-label="Skill keys"
                ref={grid}
                onKeyDown={navigate}
              >
                {Array.from({ length: bankSize }, (_, i) => {
                  const index = first + i;
                  const item = skills[index];
                  const label = item ? keyText(item) : "";
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!item}
                      aria-hidden={!item}
                      aria-label={
                        item && item.name !== label ? item.name : undefined
                      }
                      onClick={() => press(index, i)}
                      aria-pressed={item ? selected === index : undefined}
                      className={
                        "key " +
                        (item?.color === "orange"
                          ? "tangerine"
                          : (item?.color ?? "ivory"))
                      }
                    >
                      <div className="cap">
                        {item && (
                          <div className="cap-top">
                            <div aria-hidden="true" className="cap-icon">
                              <CapIcon name={item.icon} label={label} />
                            </div>
                            <span>{label}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
                {["Previous", "Next"].map((name, i) => (
                  <button
                    type="button"
                    key={name}
                    aria-label={name}
                    className="key graphite"
                    onClick={() => press(count + i, bankSize + i)}
                  >
                    <div className="cap">
                      <div className="cap-top">
                        {i === 0 ? <ArrowLeft /> : <ArrowRight />}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="deck-footer">
                <span>RC / 10</span>
                <span>R. CHAUHAN</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
