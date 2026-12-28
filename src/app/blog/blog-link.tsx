"use client";

import Link, { useLinkStatus } from "next/link";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Orbit } from "./feedback";

// Only guard the active navigation. Modified clicks and new tabs bypass onNavigate.
export function BlogLink({ onNavigate, ...props }: ComponentProps<typeof Link>) {
  const link = useRef<HTMLAnchorElement>(null);
  return (
    <Link
      {...props}
      ref={link}
      onNavigate={(event) => {
        if (link.current?.querySelector(".blog-link-pending")) event.preventDefault();
        else onNavigate?.(event);
      }}
    />
  );
}

export function BlogIcon({ children }: { children?: ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="blog-link-pending" role="status">
      <Orbit />
      <span className="visually-hidden">Loading…</span>
    </span>
  ) : children;
}
