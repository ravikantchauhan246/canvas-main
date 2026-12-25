import { useEffect, useRef, useState } from "react";
import { type Article, type Mode, type WorkingCopy } from "@/lib/blog/types";
import { type BlogAPI, errorMessage, unwrap } from "./ui";

export function useDraft(initial: WorkingCopy, api: BlogAPI, saved: (item: WorkingCopy) => void) {
  const [item, setItem] = useState(initial);
  const [doc, setDoc] = useState(initial.content);
  const [saving, setSaving] = useState(false),
    [issue, setIssue] = useState("");
  const [dirty, setDirty] = useState(false);
  const current = useRef(initial),
    latest = useRef(initial.content),
    stored = useRef(initial.content);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const active = useRef<Promise<boolean> | null>(null);

  // Keep only one write in flight. A publish or back click must include keystrokes
  // entered while the last autosave was waiting for its new revision number.
  async function persist(mode: Mode = "draft", when?: string): Promise<boolean> {
    clearTimeout(timer.current);
    while (active.current) {
      if (!(await active.current)) return false;
    }
    const content = latest.current;
    if (mode === "draft" && content === stored.current) return true;
    setSaving(true);
    setIssue("");
    const { id, revision } = current.current;
    const pending = unwrap(api.saveArticle({ id, revision, content, mode, when }))
      .then((result) => {
        stored.current = content;
        current.current = result;
        setItem(result);
        saved(result);
        setDirty(latest.current !== content);
        return true;
      })
      .catch((e) => {
        setIssue(errorMessage(e));
        return false;
      });
    active.current = pending;
    const ok = await pending;
    active.current = null;
    setSaving(false);
    return ok;
  }
  async function flush() {
    do {
      if (!(await persist())) return false;
    } while (latest.current !== stored.current);
    return true;
  }
  function change(fields: Partial<Article>) {
    latest.current = { ...latest.current, ...fields };
    setDoc(latest.current);
    setDirty(true);
    setIssue("");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void persist(), 1200);
  }
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (latest.current !== stored.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  return { item, doc, change, persist, flush, saving, issue, dirty };
}
