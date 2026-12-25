"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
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
      form.reset();
      setStatus("sent");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        form
          .closest("#contact")
          ?.querySelector(".plane")
          ?.animate(
            [
              { transform: "translate(0,0)", opacity: 1 },
              {
                transform: "translate(180px,-140px) rotate(9deg)",
                opacity: 0,
                offset: 0.48,
              },
              { transform: "translate(-38px,32px)", opacity: 0, offset: 0.5 },
              { transform: "translate(0,0)", opacity: 1 },
            ],
            { duration: 1050, easing: "ease-in-out" },
          );
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => {
        if (status !== "sending") setStatus("idle");
      }}
    >
      <fieldset disabled={status === "sending"}>
        <label>
          Name
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={100}
            placeholder="Your name"
          />
        </label>
        <label>
          Email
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
          Message
          <textarea
            name="message"
            required
            rows={4}
            maxLength={5000}
            placeholder="What would you like to discuss?"
          />
        </label>
        <button className="pill primary" type="submit">
          {status === "sending" ? "Sending…" : "Send message"}{" "}
          <ArrowUpRight size={18} />
        </button>
      </fieldset>
      <p role="status">
        {status === "sent" && "Thanks! Your message was sent."}
        {status === "error" &&
          "Couldn’t send your message. Please retry or email me directly."}
      </p>
    </form>
  );
}
