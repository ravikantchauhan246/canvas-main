"use client";
import { Brand } from "@/components/brand";
import { gsap } from "gsap";
import { type ReactNode, useRef } from "react";
import { ArrowUpRight, ChevronsDown, RotateCcw } from "lucide-react";
import type { DATA } from "@/data/resume";
import { Kicker, Title, Bars, Grip } from "./elements";
export function Experience({
  job,
  uni,
  children,
}: {
  job: (typeof DATA.work)[number];
  uni: (typeof DATA.education)[number];
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  function print() {
    if (
      !sheet.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    gsap.fromTo(
      sheet.current,
      { yPercent: -101 },
      { yPercent: 0, duration: 1.1, ease: "steps(34)", overwrite: true },
    );
  }
  return (
    <section className="chapter" id="work">
      <div className="wrap body-grid">
        <div className="copy">
          <Kicker n="02">Background</Kicker>
          <Title>Experience</Title>
          <p className="lead">
            {job.title} at{" "}
            <a
              href={job.href}
              target="_blank"
              rel="noreferrer"
              className="under"
            >
              {job.company}
              <ArrowUpRight size={20} />
            </a>
          </p>
          <p className="blurb">
            I work with teams across the business to translate their processes
            into Salesforce screens and automation.
          </p>
          {children}
        </div>
        <div className="visual print-scene">
          <div className="printer">
            <div className="machine">
              <div className="case-edge" />
              <div className="machine-top">
                <div className="printer-label">
                  <i />
                  RC–02
                </div>
                <div className="vents" />
                <div className="power-led" />
                <button
                  onClick={print}
                  title="Replay paper feed"
                  aria-label="Replay paper feed"
                >
                  <ChevronsDown />
                </button>
              </div>
              <div className="slot" />
            </div>
            <div className="feed">
              <div className="sheet" ref={sheet}>
                <div className="sprockets" />
                <div className="sprockets right" />
                <div className="paper-header">
                  <Brand />
                  <span>
                    RAVIKANT CHAUHAN
                    <br />
                    CAREER HISTORY
                  </span>
                </div>
                <div className="ink">
                  <div className="paper-dates">
                    {job.start} — {job.end} · {job.location}
                  </div>
                  <h3>{job.company}</h3>
                  <p>{job.title}</p>
                  <small>Salesforce &nbsp;·&nbsp; LWC &nbsp;·&nbsp; Apex</small>
                </div>
                <div className="ink" id="education">
                  <div className="paper-dates">
                    {uni.start} — {uni.end}
                  </div>
                  <h3>
                    <a href={uni.href} target="_blank" rel="noreferrer">
                      {uni.school}
                    </a>
                  </h3>
                  <p>{uni.degree}</p>
                </div>
                <div className="paper-footer">
                  <Bars /> <span>01 / 01</span>
                </div>
              </div>
              <div className="slot-shadow" />
            </div>
          </div>
          <Grip onClick={print}>
            <RotateCcw />
            Replay print
          </Grip>
        </div>
      </div>
    </section>
  );
}
