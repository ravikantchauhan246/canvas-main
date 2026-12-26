import { useRef } from "react";
import {
  Activity,
  ChevronsDown,
  ReceiptText,
  RotateCcw,
  Scissors,
} from "lucide-react";
import type { DATA } from "@/data/resume";
import { dates, indexText, type Job } from "@/lib/portfolio";
import { Brand } from "../brand";
import { DeviceCable } from "./device-cable";
import { Bars } from "./elements";
import { usePaperFeed } from "./use-paper-feed";

export function ReceiptPrinter({
  job,
  uni,
  index,
  total,
  copy,
  next,
  replay,
}: {
  job?: Job;
  uni: (typeof DATA.education)[number];
  index: number;
  total: number;
  copy: number;
  next: () => void;
  replay: () => void;
}) {
  const pluck = useRef<HTMLButtonElement>(null);
  const { printer, tear, feed, reprint } = usePaperFeed(copy, next, replay);
  const period = job ? dates(job) : "";
  const dateline = [period, job?.location].filter(Boolean).join(" · ");
  const feedLabel = total > 1 ? "Print next role" : "Replay paper feed";
  return (
    <div className="visual print-scene">
      <div ref={printer} className="printer">
        <DeviceCable device="printer" button={pluck} />
        <div className="machine">
          <div className="brandline">
            <Brand />
            <i className="mini-stripes" />
            <span>
              THERMAL
              <br />
              RC–02
            </span>
          </div>
          <div className="printer-status" aria-hidden="true">
            <ReceiptText />
          </div>
          <i className="printer-led" aria-hidden="true" />
          <button
            type="button"
            className="feed-key"
            ref={feed}
            title={feedLabel}
            aria-label={feedLabel}
          >
            <ChevronsDown strokeWidth={2.6} />
          </button>
        </div>
        <div className="feed">
          <div className="sheet">
            <div className="paper-stock">
              <div className="paper-header">
                <Brand />
                <span>
                  Ravikant Chauhan
                  <br />
                  Career history
                </span>
                <span className="paper-index">
                  {indexText(index + 1)} / {indexText(total || 1)}
                </span>
              </div>
              {job && (
                <div className="ink paper-role">
                  <div className="paper-dates">
                    {dateline.length <= 35 ? dateline : period}
                  </div>
                  <h3>{job.company}</h3>
                  <p>{job.title}</p>
                  {job.achievements.length > 0 ? (
                    <small className="paper-achievement">
                      {job.achievements[0]}
                    </small>
                  ) : (
                    job.technologies.length > 0 && (
                      <small>{job.technologies.join(" · ")}</small>
                    )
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
                <div>
                  <Bars count={43} />
                  <span>RC–02 · {String(copy).padStart(4, "0")}</span>
                </div>
                <span className="tear-label">
                  <ChevronsDown />
                  <span>Pull to tear</span>
                </span>
              </div>
            </div>
          </div>
          <div className="slot-shadow" />
        </div>
      </div>
      <span className="visually-hidden" role="status">
        {copy > 1 && `Receipt ${copy} for ${job?.company || uni.school}`}
      </span>
      <div className="print-actions">
        <button type="button" className="grip" ref={tear}>
          <Scissors />
          Tear off
        </button>
        <button type="button" className="grip" ref={reprint}>
          <RotateCcw />
          Replay print
        </button>
        <button type="button" className="grip" ref={pluck}>
          <Activity />
          Pluck cable
        </button>
      </div>
    </div>
  );
}
