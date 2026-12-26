"use client";
import { Brand } from "@/components/brand";
import { gsap } from "gsap";
import { type ReactNode, useRef, useState } from "react";
import { ArrowUpRight, ChevronsDown, RotateCcw } from "lucide-react";
import { dates, indexText, type Job } from "@/lib/portfolio";
import Image from "next/image";
import type { DATA } from "@/data/resume";
import { Kicker, Title, Bars, Grip } from "./elements";
export function Experience({
  jobs,
  logoBase,
  initial = 0,
  uni,
  children,
}: {
  jobs: Job[];
  logoBase: string;
  initial?: number;
  uni: (typeof DATA.education)[number];
  children?: ReactNode;
}) {
  const [selected, setIndex] = useState(initial);
  const index = selected < jobs.length ? selected : 0;
  const job = jobs[index];
  const many = jobs.length > 1;
  function select(next: number) {
    setIndex((next + jobs.length) % jobs.length);
    print();
  }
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
          {many && (
            <div className="career-picker">
              <button
                type="button"
                aria-label="Previous experience"
                onClick={() => select(index - 1)}
              >
                ←
              </button>
              <select
                aria-label="Choose experience"
                value={index}
                onChange={(e) => select(Number(e.target.value))}
              >
                {jobs.map((j, i) => (
                  <option value={i} key={i}>
                    {indexText(i + 1)} · {j.company} / {j.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next experience"
                onClick={() => select(index + 1)}
              >
                →
              </button>
            </div>
          )}
          {job ? (
            <div key={index} className="role-copy" aria-live="polite">
              <p className="lead">
                {job.logo && (
                  <Image
                    alt=""
                    unoptimized
                    src={logoBase + job.logo}
                    width={40}
                    height={40}
                  />
                )}
                {job.title} at{" "}
                {job.href ? (
                  <a
                    href={job.href}
                    target="_blank"
                    rel="noreferrer"
                    className="under"
                  >
                    {job.company} <ArrowUpRight size={20} />
                  </a>
                ) : (
                  job.company
                )}
              </p>
              {(many || job.kind || job.location.length > 10) && (
                <p className="role-meta">
                  {[dates(job), job.kind, job.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              <p className="blurb">{job.description}</p>
              {job.technologies.join(" · ").length > 38 && (
                <p className="role-meta">{job.technologies.join(" · ")}</p>
              )}
              {(["responsibilities", "achievements"] as const).map(
                (group) =>
                  job[group].length > 0 && (
                    <details key={group} className="role-details">
                      <summary>
                        {group === "achievements"
                          ? "Achievements"
                          : "Responsibilities"}
                      </summary>
                      <ul>
                        {job[group].map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </details>
                  ),
              )}
            </div>
          ) : (
            <p className="lead">
              {uni.degree} · {uni.school}
            </p>
          )}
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
                  onClick={many ? () => select(index + 1) : print}
                  title={many ? "Print next role" : "Replay paper feed"}
                  aria-label={many ? "Print next role" : "Replay paper feed"}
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
                {job && (
                  <div className="ink paper-role">
                    <div className="paper-dates">
                      {[dates(job), job.location].filter(Boolean).join(" · ")}
                    </div>
                    <h3>{job.company}</h3>
                    <p>{job.title}</p>
                    {job.technologies.length > 0 && (
                      <small>{job.technologies.join(" · ")}</small>
                    )}
                  </div>
                )}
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
                  <Bars />{" "}
                  <span>
                    {indexText(index + 1)} / {indexText(jobs.length || 1)}
                  </span>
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
