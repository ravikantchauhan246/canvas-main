import { useState } from "react";
import Image from "next/image";
import { Archive, Eye, History, Plus, Upload } from "lucide-react";
import { CapIcon } from "@/components/desk/skills";
import {
  blank,
  colors,
  icons,
  itemTitle,
  keyText,
  validate,
  type Item,
  type Job,
  type Change,
  type Skill,
} from "@/lib/portfolio";
import { Modal, unwrap, errorMessage } from "../ui";
import { uploadLogo } from "../portfolio-actions";

type Props = {
  item: Item;
  demo: boolean;
  logoBase: string;
  skills: string[];
  busy: boolean;
  save: (change: Change, message: string) => Promise<void>;
  close: () => void;
  error: string;
  clear: () => void;
  preview: (item: Item) => void;
  promote: (item: Item) => void;
};

export default function EditEntry({
  item,
  demo,
  logoBase,
  skills,
  busy,
  save,
  close,
  error,
  clear,
  preview,
  promote,
}: Props) {
  const [d, setDraft] = useState(item.draft);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);
  const { id, revision, section } = item;
  const noun = section === "skills" ? "skill" : "role";
  const disabled = busy || uploading;
  const dirty = JSON.stringify(d) !== JSON.stringify(item.draft);

  function update(patch: Partial<Job & Skill>) {
    setDraft((prev) => ({ ...prev, ...patch }));
    setMessage("");
    clear();
  }
  function discard() {
    return !dirty || window.confirm("Discard your unsaved edits?");
  }
  function submit(action: "draft" | "publish" | "preview") {
    try {
      const raw =
        "company" in d
          ? {
              ...d,
              technologies: d.technologies.filter((s) => s.trim()),
              responsibilities: d.responsibilities.filter((s) => s.trim()),
              achievements: d.achievements.filter((s) => s.trim()),
            }
          : d;
      const content = validate(section, raw, action !== "draft");
      if (action === "preview") return preview({ ...item, draft: content });
      void save(
        { section, action, id, revision, content },
        action === "draft"
          ? "Draft saved. The live site is unchanged."
          : itemTitle(content) + " published.",
      );
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }
  async function upload(file: File) {
    setUploading(true);
    setMessage("");
    clear();
    const form = new FormData();
    form.set("file", file);
    try {
      update({ logo: await unwrap(uploadLogo(form)) });
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setUploading(false);
    }
  }
  function withdraw(action: "archive" | "unpublish") {
    const verb = action === "archive" ? "Archive" : "Unpublish";
    if (
      !window.confirm(
        verb +
          " this " +
          noun +
          "? It will be removed from the live site. Unsaved edits will be discarded.",
      )
    )
      return;
    void save(
      { section, action, id, revision },
      action === "archive"
        ? "Archived. Restore it from the Archived tab."
        : "Removed from the site and kept as a draft.",
    );
  }
  function anotherRole(job: Job) {
    if (!discard()) return;
    const { company, href, location, kind, logo } = job;
    promote({
      ...item,
      id: crypto.randomUUID(),
      revision: 0,
      history: [],
      published: null,
      draft: {
        ...(blank("experience") as Job),
        company,
        href,
        location,
        kind,
        logo,
      },
    });
  }

  return (
    <Modal
      wide
      title={(revision ? "Edit " : "Add ") + noun}
      close={() => {
        if (!disabled && discard()) close();
      }}
    >
      <form
        className="pf-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit("draft");
        }}
      >
        <fieldset disabled={disabled} className="pf-fields">
          {"name" in d ? (
            <>
              <div className="pf-key-example pf-wide">
                <div className="pf-symbol" data-color={d.color}>
                  <CapIcon name={d.icon} label={keyText(d) || "RC"} />
                  <span>{keyText(d) || "Label"}</span>
                </div>
                <div>
                  <strong>{d.name || "New skill"}</strong>
                  <small>
                    Use a short key label for names longer than ten characters.
                    The full name appears in Skills.
                  </small>
                </div>
              </div>
              <label>
                Skill name
                <input
                  maxLength={50}
                  placeholder="Salesforce Flow"
                  value={d.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label>
                Key label
                <input
                  maxLength={10}
                  value={d.label}
                  placeholder={d.name.length > 10 ? "Flow" : "Use skill name"}
                  onChange={(e) => update({ label: e.target.value })}
                />
              </label>
              <label>
                Category
                <input
                  maxLength={32}
                  placeholder="Automation"
                  value={d.category}
                  onChange={(e) => update({ category: e.target.value })}
                />
              </label>
              <label>
                Icon
                <select
                  value={d.icon}
                  onChange={(e) => update({ icon: e.target.value })}
                >
                  {icons.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <div
                className="pf-wide pf-palette"
                role="group"
                aria-label="Key color"
              >
                {colors.map((color) => (
                  <button
                    className="btn"
                    key={color}
                    data-color={color}
                    aria-pressed={color === d.color}
                    onClick={() => update({ color })}
                    type="button"
                  >
                    <i />
                    {color}
                  </button>
                ))}
              </div>
              <label className="pf-wide">
                Description
                <textarea
                  rows={3}
                  maxLength={250}
                  placeholder="How have you used this skill?"
                  value={d.description}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Company
                <input
                  value={d.company}
                  maxLength={80}
                  onChange={(e) => update({ company: e.target.value })}
                />
              </label>
              <label>
                Job title
                <input
                  maxLength={90}
                  value={d.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label>
                Employment type
                <select
                  value={d.kind}
                  onChange={(e) => update({ kind: e.target.value })}
                >
                  <option value="">Unspecified</option>
                  {[
                    "Full-time",
                    "Part-time",
                    "Contract",
                    "Internship",
                    "Freelance",
                    "Self-employed",
                    "Apprenticeship",
                  ].map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label>
                Location
                <input
                  maxLength={60}
                  value={d.location}
                  placeholder="Pune, India"
                  onChange={(e) => update({ location: e.target.value })}
                />
              </label>
              <label>
                Start month
                <input
                  type="month"
                  placeholder="YYYY-MM"
                  value={d.start}
                  onChange={(e) => update({ start: e.target.value })}
                />
              </label>
              <label>
                End month
                <input
                  type="month"
                  placeholder="YYYY-MM"
                  value={d.end}
                  min={d.start}
                  disabled={!d.end}
                  onChange={(e) => update({ end: e.target.value })}
                />
              </label>
              <label className="pf-wide pf-check">
                <input
                  type="checkbox"
                  checked={!d.end}
                  onChange={(e) =>
                    update({
                      end: e.target.checked
                        ? ""
                        : new Date().toISOString().slice(0, 7),
                    })
                  }
                />
                I currently work in this role
              </label>
              <label className="pf-wide">
                Summary
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="What did you build or improve?"
                  value={d.description}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </label>
              <div className="pf-wide">
                <label>
                  Technologies
                  <input
                    value={d.technologies.join(",")}
                    placeholder="Comma-separated names"
                    onChange={(e) =>
                      update({ technologies: e.target.value.split(",") })
                    }
                  />
                </label>
                <div className="pf-tags">
                  {[...new Set(skills)].map((name) => {
                    const names = d.technologies
                        .map((s) => s.trim())
                        .filter(Boolean),
                      selected = names.includes(name);
                    return (
                      <button
                        type="button"
                        key={name}
                        aria-pressed={selected}
                        onClick={() =>
                          update({
                            technologies: selected
                              ? names.filter((n) => n !== name)
                              : [...names, name],
                          })
                        }
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label>
                Responsibilities
                <textarea
                  rows={3}
                  placeholder="One bullet per line"
                  value={d.responsibilities.join("\n")}
                  onChange={(e) =>
                    update({ responsibilities: e.target.value.split("\n") })
                  }
                />
              </label>
              <label>
                Achievements
                <textarea
                  rows={3}
                  placeholder="One bullet per line"
                  value={d.achievements.join("\n")}
                  onChange={(e) =>
                    update({ achievements: e.target.value.split("\n") })
                  }
                />
              </label>
              <label>
                Company website
                <input
                  type="url"
                  placeholder="https://"
                  value={d.href}
                  onChange={(e) => update({ href: e.target.value })}
                />
              </label>
              <div className="pf-logo">
                {d.logo && (
                  <>
                    <Image
                      src={logoBase + d.logo}
                      width={36}
                      height={36}
                      alt="Company logo"
                      unoptimized
                    />
                    <button type="button" onClick={() => update({ logo: "" })}>
                      Remove
                    </button>
                  </>
                )}
                {!demo && (
                  <label className="btn">
                    <Upload /> {uploading ? "Uploading…" : "Upload logo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void upload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
                <small>
                  {demo
                    ? "Logo uploads require Supabase."
                    : "Public image · PNG, JPEG or WebP up to 1 MB"}
                </small>
              </div>
              <label className="pf-wide">
                Résumé description
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={d.resume}
                  placeholder="Leave blank to reuse the summary in the PDF."
                  onChange={(e) => update({ resume: e.target.value })}
                />
              </label>
              {revision > 0 && (
                <div className="pf-wide">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => anotherRole(d)}
                  >
                    <Plus /> Add another role at this company
                  </button>
                </div>
              )}
            </>
          )}
          {item.history.length > 0 && (
            <div className="pf-wide pf-history">
              <History size={18} />
              <select
                aria-label="Version history"
                value={version}
                onChange={(e) => setVersion(Number(e.target.value))}
              >
                {item.history.map((v, i) => (
                  <option key={v.revision} value={i}>
                    Version {v.revision} · {new Date(v.saved).toLocaleString()}
                  </option>
                ))}
              </select>
              <button
                className="btn"
                type="button"
                onClick={() => {
                  if (discard()) {
                    setDraft(item.history[version].content);
                    setMessage("");
                    clear();
                  }
                }}
              >
                Load version
              </button>
              <small>
                Loading a previous version only changes this form. Save or
                publish to keep it.
              </small>
            </div>
          )}
          {revision > 0 && (
            <div className="pf-wide pf-manage">
              <button
                title="Archive"
                type="button"
                className="btn"
                disabled={disabled}
                onClick={() => withdraw("archive")}
              >
                <Archive /> Archive
              </button>
              {item.published && (
                <button
                  type="button"
                  className="btn"
                  disabled={disabled}
                  onClick={() => withdraw("unpublish")}
                >
                  Unpublish
                </button>
              )}
            </div>
          )}
        </fieldset>
        <div className="pf-save">
          {(message || error) && <p role="alert">{message || error}</p>}
          <div className="pf-actions">
            <button
              type="button"
              className="btn pf-preview"
              disabled={disabled}
              onClick={() => submit("preview")}
            >
              <Eye /> Preview
            </button>
            <button type="submit" className="btn" disabled={disabled}>
              Save draft
            </button>
            <button
              type="button"
              className="btn hot"
              disabled={disabled}
              onClick={() => submit("publish")}
            >
              {item.published ? (
                <>
                  Publish<span> changes</span>
                </>
              ) : (
                "Publish"
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
