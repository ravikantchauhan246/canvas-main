import { lazy, Suspense, useEffect, useState, type PointerEvent } from "react";
import {
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  BriefcaseBusiness,
} from "lucide-react";
import {
  blank,
  dates,
  itemTitle,
  indexText,
  keyText,
  type Change,
  type Item,
  type Section,
} from "@/lib/portfolio";
import { CapIcon } from "@/components/desk/skills";
import { Modal, errorMessage, unwrap } from "../ui";
import { changePortfolio, loadPortfolio } from "../portfolio-actions";
import EditEntry from "./edit";
import "./portfolio.css";

const Preview = lazy(() => import("./preview"));

async function read(demo: boolean) {
  if (demo) return { items: (await import("./demo")).examples(), logoBase: "" };
  return unwrap(loadPortfolio());
}

export default function PortfolioPanel({
  section,
  demo,
}: {
  section: Section;
  demo: boolean;
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof read>>>();
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [preview, setPreview] = useState<Item | null>(null);
  const [removing, setRemoving] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<{
    from: number;
    to: number;
    pointer: number;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    read(demo)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [demo, attempt]);
  const isSkills = section === "skills";
  const noun = isSkills ? "skill" : "role";
  const all = data?.items.filter((row) => row.section === section) ?? [];
  const rows = all.filter((row) => row.archived === archived);

  function open(item?: Item) {
    setError("");
    setNotice("");
    setEditing(
      item ?? {
        id: crypto.randomUUID(),
        section,
        draft: blank(section),
        revision: 0,
        archived: false,
        history: [],
        edited_at: "",
        published: null,
      },
    );
  }

  async function save(change: Change, message: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (demo) (await import("./demo")).simulate(change);
      else await unwrap(changePortfolio(change));
      setEditing(null);
      setRemoving(null);
      if (change.action === "restore") setArchived(false);
      setNotice(message);
      setData(await read(demo));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    if (busy || archived || from === to || to < 0 || to >= rows.length) return;
    const before = rows.map((row) => row.id);
    const after = before.slice();
    after.splice(to, 0, ...after.splice(from, 1));
    void save(
      { section, action: "order", before, after },
      "Display order saved.",
    );
  }
  function hover(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const row = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-slot]");
    if (row) setDrag({ ...drag, to: Number(row.dataset.slot) });
  }

  return (
    <div className="pf">
      {error && !editing && !removing && (
        <div role="alert">
          {error}{" "}
          <button
            className="btn"
            onClick={() => {
              setError("");
              setAttempt((n) => n + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      {!data ? (
        !error && <p className="studio-note">Loading {section}…</p>
      ) : (
        <>
          <div className="pf-tools">
            <div className="studio-filters">
              {[false, true].map((state) => (
                <button
                  key={String(state)}
                  disabled={busy}
                  aria-pressed={archived === state}
                  onClick={() => {
                    setArchived(state);
                    setNotice("");
                    setError("");
                  }}
                >
                  {state ? "Archived" : "Active"}
                  <span>
                    {all.filter((row) => row.archived === state).length}
                  </span>
                </button>
              ))}
            </div>
            {!archived && (
              <button
                className="btn hot"
                disabled={busy}
                onClick={() => open()}
              >
                <Plus /> Add {noun}
              </button>
            )}
          </div>
          <p className="studio-note">
            {archived
              ? "Restore an entry as a private draft, or permanently delete it."
              : isSkills
                ? "Each bank holds ten published skills. Drag to reorder the keys or use the arrows."
                : "Put your latest role first. Drag or use the arrows to set the receipt order."}
          </p>
          <div role="status" className="pf-status">
            {busy ? "Saving…" : notice}
          </div>
          {!rows.length ? (
            <div className="nothing">
              No {archived ? "archived " : ""}
              {isSkills ? "skills" : "roles"} yet.
            </div>
          ) : (
            <div className="pf-list" aria-busy={busy}>
              {rows.map((item, i) => {
                const d = item.draft;
                const title = itemTitle(d);
                const status = !item.published
                  ? "Draft"
                  : JSON.stringify(item.published) ===
                      JSON.stringify(item.draft)
                    ? "Published"
                    : "Unpublished edits";
                const order = rows
                  .slice(0, i + 1)
                  .filter((r) => r.published).length;
                return (
                  <div
                    className="pf-row"
                    key={item.id}
                    data-slot={i}
                    data-drop={
                      drag?.to === i && drag.from !== i
                        ? drag.from < i
                          ? "after"
                          : "before"
                        : undefined
                    }
                  >
                    {!archived && (
                      <span
                        className="pf-handle"
                        aria-hidden="true"
                        title="Drag to reorder"
                        onPointerDown={(e) => {
                          if (!busy && e.isPrimary && e.button === 0) {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            setDrag({ from: i, to: i, pointer: e.pointerId });
                          }
                        }}
                        onPointerMove={hover}
                        onPointerUp={(e) => {
                          if (drag?.pointer === e.pointerId) {
                            move(drag.from, drag.to);
                            setDrag(null);
                          }
                        }}
                        onLostPointerCapture={() => setDrag(null)}
                      >
                        <GripVertical size={18} />
                      </span>
                    )}
                    <div
                      className="pf-symbol"
                      data-color={"icon" in d ? d.color : "plain"}
                      aria-hidden="true"
                    >
                      {"icon" in d ? (
                        <CapIcon name={d.icon} label={keyText(d)} />
                      ) : (
                        <BriefcaseBusiness />
                      )}
                    </div>
                    <div className="pf-name">
                      <strong>{title}</strong>
                      <small>
                        {"category" in d
                          ? d.category || "No category"
                          : [d.title, d.start ? dates(d) : ""]
                              .filter(Boolean)
                              .join(" · ")}
                      </small>
                    </div>
                    {!archived && (
                      <div className="pf-badge" data-live={!!item.published}>
                        {status}
                      </div>
                    )}
                    <div className="pf-controls">
                      {archived ? (
                        <>
                          <button
                            className="btn"
                            disabled={busy}
                            onClick={() =>
                              save(
                                {
                                  action: "restore",
                                  section,
                                  id: item.id,
                                  revision: item.revision,
                                },
                                "Restored as a draft.",
                              )
                            }
                          >
                            <ArchiveRestore /> Restore
                          </button>
                          <button
                            className="ico"
                            disabled={busy}
                            aria-label={"Delete " + title}
                            onClick={() => setRemoving(item)}
                          >
                            <Trash2 />
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="pf-number">
                            {item.published ? indexText(order) : "—"}
                          </span>
                          <button
                            className="ico"
                            disabled={busy || i === 0}
                            aria-label={"Move " + title + " up"}
                            onClick={() => move(i, i - 1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            className="ico"
                            disabled={busy || i === rows.length - 1}
                            aria-label={"Move " + title + " down"}
                            onClick={() => move(i, i + 1)}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            className="ico"
                            disabled={busy}
                            aria-label={"Preview " + title}
                            onClick={() => setPreview(item)}
                          >
                            <Eye />
                          </button>
                          <button
                            className="ico"
                            disabled={busy}
                            aria-label={"Edit " + title}
                            onClick={() => open(item)}
                          >
                            <Pencil />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {editing && (
            <EditEntry
              key={editing.id}
              item={editing}
              busy={busy}
              demo={demo}
              logoBase={data.logoBase}
              skills={data.items.flatMap((r) =>
                r.published && "name" in r.published ? [r.published.name] : [],
              )}
              save={save}
              error={error}
              clear={() => setError("")}
              close={() => {
                setEditing(null);
                setError("");
              }}
              preview={setPreview}
              promote={open}
            />
          )}
          {preview && (
            <Suspense fallback={null}>
              <Preview
                item={preview}
                entries={rows}
                logoBase={data.logoBase}
                close={() => setPreview(null)}
              />
            </Suspense>
          )}
          {removing && (
            <Modal
              title={"Delete " + noun + "?"}
              close={() => {
                if (!busy) {
                  setRemoving(null);
                  setError("");
                }
              }}
            >
              <p>
                “{itemTitle(removing.draft)}” and its version history will be
                permanently deleted.
              </p>
              {error && <p role="alert">{error}</p>}
              <button
                className="btn danger"
                disabled={busy}
                onClick={() =>
                  save(
                    {
                      action: "delete",
                      section,
                      id: removing.id,
                      revision: removing.revision,
                    },
                    "Entry deleted.",
                  )
                }
              >
                Delete permanently
              </button>
            </Modal>
          )}
        </>
      )}
    </div>
  );
}
