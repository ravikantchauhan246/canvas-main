"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, CornerDownLeft, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { Tags, Cover } from "@/app/blog/presentation";
import { ReadTracker } from "@/app/blog/tracker";
import { Bars, Kicker, Title } from "./elements";

type Label = { slug: string; title: string; publishedAt: string };
type Post = {
  date: string;
  source: string;
  track: boolean;
  metadata: { title: string; tags?: string[]; image?: string; alt?: string };
};

function Reader({ slug, close }: { slug: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [post, show] = useState<Post | null>(null);
  const [failed, fail] = useState(false);
  // Close before React removes the dialog so the browser restores focus.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    fetch("/api/blog/read/" + encodeURIComponent(slug), {
      signal: request.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (!request.signal.aborted) show(data);
      })
      .catch(() => {
        if (!request.signal.aborted) fail(true);
      });
    return () => request.abort();
  }, [slug]);

  return (
    <dialog
      className="reader"
      aria-label="Article reader"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <article>
        <div className="dialog-top">
          <Brand />
          <button
            onClick={close}
            className="icon-button circle"
            aria-label="Close article"
          >
            <X size={20} />
          </button>
        </div>
        {post ? (
          <>
            <p className="eyebrow">{post.date}</p>
            <Title>{post.metadata.title}</Title>
            <Tags tags={post.metadata.tags} />
            {post.metadata.image && (
              <Cover src={post.metadata.image} alt={post.metadata.alt || ""} />
            )}
            <div
              className="prose"
              dangerouslySetInnerHTML={{ __html: post.source }}
            />
            {post.track && <ReadTracker slug={slug} />}
          </>
        ) : (
          <p role="status">
            {failed ? "This article couldn’t be loaded." : "Opening article…"}
          </p>
        )}
        <Link href={failed ? "/blog" : "/blog/" + slug} className="linebtn">
          {failed ? "All articles" : "Open on the blog"} <ArrowUpRight />
        </Link>
      </article>
    </dialog>
  );
}

function Disk({ label }: { label: Label | null }) {
  const title = label?.title || "Blog";
  const length = title.length;
  const date = label
    ? new Date(label.publishedAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "RC / 04";
  return (
    <div className="diskbody" aria-hidden="true">
      <div className="disknotch" />
      <div className="slider">
        <div className="data-hole" />
        <div className="shutter">
          <div className="window" />
          <div className="etched">
            <Brand />
          </div>
        </div>
      </div>
      <b className="hd">HD</b>
      <ArrowUp className="emboss" />
      <i className="lock l" />
      <i className="lock r" />
      <div className="sticker">
        <div className="stickerTop">
          <span>RC / JOURNAL</span> <span>{label ? "LATEST" : "INDEX"}</span>
        </div>
        <div
          className="fileTitle"
          style={{
            fontSize: length <= 13 ? "14cqw" : length <= 27 ? "9cqw" : "6.6cqw",
          }}
        >
          <div>
            {title}
            <span>.</span>
          </div>
        </div>
        <div className="footlabel">
          <span>{date}</span>
          <Bars count={26} />
        </div>
      </div>
    </div>
  );
}

export function Writing() {
  const section = useRef<HTMLElement>(null);
  // An empty archive (null) has its own label. Don't flash it while loading.
  const [latest, setLatest] = useState<Label | null>();
  const [reading, open] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        fetch("/api/blog/latest", { signal: request.signal })
          .then((res) => {
            if (!res.ok) throw new Error();
            return res.json();
          })
          .then((post) => {
            if (!request.signal.aborted) setLatest(post);
          })
          .catch(() => {
            if (!request.signal.aborted) setLatest(null);
          });
      },
      { rootMargin: "720px" },
    );
    observer.observe(section.current!);
    return () => {
      observer.disconnect();
      request.abort();
    };
  }, []);
  const href = latest ? "/blog/" + latest.slug : "/blog";
  function preview(e: { preventDefault: () => void }) {
    if (latest) {
      e.preventDefault();
      open(true);
    }
  }
  return (
    <section ref={section} className="chapter" id="blog">
      <div className="wrap body-grid">
        <div className="copy">
          <Kicker n="04">Writing</Kicker>
          <Title>Blog</Title>
          <p className="blurb">
            Notes on software development, life and the things I’m learning
            along the way.
          </p>
          {latest ? (
            <Link
              className="post-link"
              href={href}
              onNavigate={preview}
              prefetch={false}
            >
              <div>
                <time dateTime={latest.publishedAt}>
                  {new Date(latest.publishedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}
                </time>
                <h3>{latest.title}</h3>
              </div>
              <div className="go-round">
                <ArrowUpRight />
              </div>
            </Link>
          ) : (
            <div className="post-link" aria-hidden="true" />
          )}
          <Link href="/blog" className="linebtn">
            All articles <ArrowUpRight />
          </Link>
        </div>
        <div className="visual writing-scene" aria-busy={latest === undefined}>
          <Link
            href={href}
            prefetch={false}
            className="disk"
            onNavigate={preview}
          >
            <span className="visually-hidden">
              {latest ? "Read " + latest.title : "Open blog"}
            </span>
            <Disk label={latest ?? null} />
          </Link>
          <Link
            className="grip"
            href={href}
            prefetch={false}
            onNavigate={preview}
          >
            <CornerDownLeft />
            {latest ? "Read article" : "Open blog"}
          </Link>
        </div>
      </div>
      {latest && reading && (
        <Reader slug={latest.slug} close={() => open(false)} />
      )}
    </section>
  );
}
