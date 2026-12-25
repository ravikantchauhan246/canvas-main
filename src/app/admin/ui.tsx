import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Result } from "@/lib/blog/types";
export type BlogAPI = Omit<typeof import("./actions"), "signIn" | "signOut">;

export function Logo() {
  return (
    <div className="studio-brand">
      <svg width="44" height="29" viewBox="0 0 62 35" fill="currentColor" aria-hidden>
        <path
          fillRule="evenodd"
          d="M0 33 7 2h14c15 0 13 18 2 21l5 10H18l-5-13-3 13zm14-23-1.5 7H19c5 0 6-7 1.5-7z"
        />
        <path d="M57 12h-9c-2-6-12-2-12 7 0 7 7 9 11 2h9C50 39 27 37 27 21 27 0 55-7 57 12" />
        <circle cx="57" cy="29.5" r="4" fill="var(--accent)" />
      </svg>{" "}
      <span>Blog studio</span>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={"studio-modal" + (wide ? " wide" : "")}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-row">
        <strong>{title}</strong>
        <button type="button" className="ico" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function dateText(time: string) {
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}
export async function unwrap<T>(call: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call;
  } catch {
    throw new Error("Could not connect. Check your connection and try again.");
  }
  if ("error" in result) throw new Error(result.error);
  return result.data;
}
