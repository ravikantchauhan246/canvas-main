import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { DATA } from "@/data/resume";
import { Experience } from "@/components/desk/experience";
import { Skills } from "@/components/desk/skills";
import type { Item, Job, Skill } from "@/lib/portfolio";
import "../../desk.css";

// Preview this edit alongside only the other entries that visitors would see.
export default function Preview({
  item,
  entries,
  logoBase,
  close,
}: {
  item: Item;
  entries: Item[];
  logoBase: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const rows = item.revision ? entries : [...entries, item];
  const visible = rows.filter((r) => r.id === item.id || r.published);
  const index = visible.findIndex((r) => r.id === item.id);
  const content = visible.map((r) =>
    r.id === item.id ? item.draft : r.published!,
  );
  return createPortal(
    <dialog
      className="pf-stage"
      ref={ref}
      aria-label="Portfolio preview"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="pf-stage-head">
        Private preview
        <button type="button" onClick={close}>
          Close preview <X size={16} />
        </button>
      </div>
      {item.section === "skills" ? (
        <Skills skills={content as Skill[]} initial={index} />
      ) : (
        <Experience
          jobs={content as Job[]}
          logoBase={logoBase}
          uni={DATA.education[0]}
          initial={index}
        />
      )}
    </dialog>,
    document.body,
  );
}
