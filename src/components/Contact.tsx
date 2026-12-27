"use client";

import { useState, type FormEvent } from "react";
import { Check, RotateCcw } from "lucide-react";
import { TypewriterKeys } from "./desk/typewriter-keys";

const paperPlane = "M60 21 90 14 73 37 72 27 86 17 69 25Z";

function Postmark() {
  return (
    <svg
      viewBox="0 0 102 51"
      className="postmark"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="76" cy="25.5" r="24" strokeWidth="1.6" />
      <circle cx="76" cy="25.5" r="20" strokeDasharray="2 2" />
      <path fill="currentColor" stroke="none" d={paperPlane} />
      {[16, 22, 28, 34].map((y) => (
        <path
          key={y}
          transform={`translate(0 ${y})`}
          strokeWidth="1.6"
          d="M1 0Q9 -5 20 0T40 0T60 0"
        />
      ))}
    </svg>
  );
}

export default function Contact({ recipient }: { recipient: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "sent") return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.append("access_key", "0fd93a7e-2dbc-47f9-9bdf-20eb2b72d9ea");
    setStatus("sending");
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || !(await response.json()).success)
        throw new Error("Submission failed");
    } catch {
      setStatus("error");
      return;
    }

    // Delivery is confirmed. A cancelled animation must never suggest a retry.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const feed = form.querySelector(".letter");
      const eject = feed?.animate?.(
        [
          { transform: "translateY(0)", opacity: 1 },
          { transform: "translateY(-64%)", opacity: 0 },
        ],
        { duration: 380, easing: "ease-in", fill: "forwards" },
      );
      await eject?.finished.catch(() => {});
      eject?.cancel();
    }
    form.reset();
    setStatus("sent");
  }

  const sent = status === "sent";
  const sending = status === "sending";
  const failed = status === "error";
  const action = sending
    ? "Sending…"
    : sent
      ? "Write another"
      : failed
        ? "Try again"
        : "Send message";

  return (
    <form
      className="typewriter"
      method="post"
      aria-label="Contact form"
      data-status={status}
      aria-busy={sending}
      onSubmit={submit}
      onInput={() => {
        if (failed) setStatus("idle");
      }}
    >
      <div className="letter-feed">
        <div className="letter">
          <div className="letterhead">
            <span>To</span> {recipient}
            <Postmark />
          </div>
          <fieldset disabled={sending || sent}>
            <label>
              <span>Name</span>
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                placeholder="Your name"
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@company.com"
              />
            </label>
            <label>
              <span>Message</span>
              <textarea
                name="message"
                required
                rows={3}
                maxLength={5000}
                placeholder="Hi Ravikant, …"
              />
            </label>
          </fieldset>
          <div role="status">
            {sent && (
              <>
                <Check aria-hidden="true" />
                <strong>Message sent.</strong>
                Thanks for getting in touch!
              </>
            )}
            {failed && "Couldn’t send. Try again or email me directly."}
          </div>
        </div>
      </div>
      <div className="writer-deck">
        <TypewriterKeys disabled={sent || sending} />
        <button
          type={sent ? "button" : "submit"}
          className="send-bar"
          aria-label={action}
          disabled={sending}
          onClick={
            sent
              ? (event) => {
                  event.preventDefault();
                  const form = event.currentTarget.form!;
                  setStatus("idle");
                  requestAnimationFrame(() =>
                    form.querySelector("input")?.focus(),
                  );
                }
              : undefined
          }
        >
          {action}
          {sent || failed ? (
            <RotateCcw aria-hidden="true" />
          ) : (
            <svg viewBox="59 13 32 25" fill="currentColor" aria-hidden="true">
              <path d={paperPlane} />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
