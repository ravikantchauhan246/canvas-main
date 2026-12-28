import { Brand } from "@/components/brand";
import "./feedback.css";

// Keep the initials still while the orange dot travels around the dial.
export function Orbit() {
  return (
    <svg className="blog-orbit" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke="currentColor" strokeOpacity=".16" strokeWidth="3" />
      <g stroke="currentColor" strokeLinecap="round">
        <path d="M4 32a28 28 0 0 1 49-18.52" strokeWidth="4" />
        <path d="M6 42.4a28 28 0 0 1-1.2-3.8" strokeWidth="4" />
        <circle cx="58.3" cy="22.4" r="3.4" fill="currentColor" />
      </g>
    </svg>
  );
}

export function BlogStatus({ children }: { children: string }) {
  return (
    <div className="blog-status" role="status">
      <span className="blog-dial" aria-hidden="true">
        <Orbit />
        <Brand />
      </span>
      {children}
    </div>
  );
}

export function ArticleSkeleton({ cover = true }: { cover?: boolean }) {
  return (
    <div className="blog-placeholder" aria-hidden="true">
      {cover ? (
        <div className="placeholder-cover" />
      ) : (
        <>
          <div className="placeholder-copy" />
          <div className="placeholder-copy" />
        </>
      )}
      <div className="placeholder-copy" />
    </div>
  );
}

export function PostSkeleton() {
  return (
    <div className="blog-placeholder" aria-hidden="true">
      <div className="placeholder-title" />
      <div className="placeholder-copy" />
    </div>
  );
}
