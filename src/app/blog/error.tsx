"use client";

import { useTransition } from "react";
import { BlogStatus } from "./feedback";

export default function BlogError({ retry }: { retry: () => void }) {
  const [pending, start] = useTransition();
  return (
    <main id="main" className="reading">
      {pending ? (
        <BlogStatus>Trying again…</BlogStatus>
      ) : (
        <>
          <p className="blog-summary" role="alert">The blog couldn’t load. Please try again.</p>
          <button className="text-link" onClick={() => start(retry)}>Try again</button>
        </>
      )}
    </main>
  );
}
