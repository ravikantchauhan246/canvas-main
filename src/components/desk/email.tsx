"use client";
import { useState, useRef } from "react";
import { Check, Copy } from "lucide-react";
export function Email({ address }: { address: string }) {
  const [copied, mark] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      mark(true);
      setTimeout(() => mark(false), 1600);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(link.current!);
      const sel = getSelection();
      if (!sel) return;
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
  return (
    <div className="mailrow">
      <a ref={link} href={"mailto:" + address} className="mail">
        {address}
      </a>
      <button
        className="icon-button"
        aria-label={copied ? "Copied" : "Copy email address"}
        title="Copy email address"
        onClick={copy}
      >
        {copied ? <Check size={18} /> : <Copy size={18} />}
      </button>
    </div>
  );
}
