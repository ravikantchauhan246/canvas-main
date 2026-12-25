"use client";
import { useEffect, useRef } from "react";

export function ReadTracker({ slug }: { slug: string }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const send = (event: string) =>
      fetch("/api/blog/event?slug=" + slug + "&event=" + event, {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    let viewed: ReturnType<typeof send> | undefined;
    let elapsed = 0,
      first = 0,
      done = false,
      nearEnd = false;
    function check() {
      if (document.hidden) {
        first = 0;
        return;
      }
      if (!viewed) viewed = send("view");
      const now = performance.now();
      if (first) elapsed += now - first;
      first = now;
      if (nearEnd && elapsed >= 15000 && !done) {
        done = true;
        void viewed.then(() => send("finish"));
        clearInterval(timer);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      nearEnd = entry.isIntersecting;
    });
    observer.observe(end.current!);
    const timer = setInterval(check, 1000);
    const start = setTimeout(check, 0);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      clearTimeout(start);
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [slug]);
  return <div aria-hidden ref={end} style={{ height: 1 }} />;
}
