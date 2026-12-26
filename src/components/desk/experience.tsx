"use client";
import { ReceiptPrinter } from "./receipt-printer";
import { type ReactNode, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { dates, indexText, type Job } from "@/lib/portfolio";
import Image from "next/image";
import type { DATA } from "@/data/resume";
import { Kicker, Title } from "./elements";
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
  const technologies = job?.technologies.join(" · ");
  const [copy, setCopy] = useState(1);
  function select(next: number) {
    if (jobs.length) setIndex((next + jobs.length) % jobs.length);
    setCopy((value) => value + 1);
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
              <p className="role-meta">
                {[dates(job), job.kind, job.location]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="blurb">{job.description}</p>
              {technologies &&
                (technologies.length > 38 || job.achievements.length > 0) && (
                  <p className="role-meta">{technologies}</p>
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
        <ReceiptPrinter
          job={job}
          uni={uni}
          index={index}
          total={jobs.length}
          copy={copy}
          next={() => select(index + 1)}
          replay={() => select(index)}
        />
      </div>
    </section>
  );
}
