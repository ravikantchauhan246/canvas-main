import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  Eye,
  ImagePlus,
  Settings2,
  X,
} from "lucide-react";
import { publishIssue, slugify, stateOf, type Media, type WorkingCopy } from "@/lib/blog/types";
import { Cover, Tags } from "../blog/presentation";
import { Modal, unwrap, errorMessage, type BlogAPI } from "./ui";
import MediaLibrary from "./media";
import Toolbar from "./toolbar";
import { useDraft } from "./use-draft";

const lowlight = createLowlight(common);
lowlight.registerAlias("java", ["apex"]);
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: { openOnClick: false, defaultProtocol: "https" },
    codeBlock: false,
  }),
  CodeBlockLowlight.configure({ lowlight }),
  Placeholder.configure({ placeholder: "Start writing your article…" }),
  TableKit,
];
type Popup = "preview" | "cover" | "image" | "alt" | "publish" | "link" | "withdraw" | null;
type Props = {
  initial: WorkingCopy;
  api: BlogAPI;
  demo: boolean;
  close: () => void;
  saved: (copy: WorkingCopy) => void;
};
export default function Editor({ initial, api, demo, close, saved }: Props) {
  const { item, doc, change, persist, flush, saving, issue, dirty } = useDraft(initial, api, saved);
  const [custom, setCustom] = useState(!!initial.content.slug);
  const [tags, setTags] = useState(initial.content.tags.join(", "));
  const [popup, setPopup] = useState<Popup>(null);
  const [image, setImage] = useState<Media | null>(null),
    [alt, setAlt] = useState("");
  const [url, setURL] = useState("");
  const [preview, setPreview] = useState("");
  const [later, setLater] = useState(false),
    [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [...extensions, Image.configure({ allowBase64: demo })],
    content: initial.content.body,
    editorProps: {
      attributes: {
        class: "prose",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Article body",
      },
    },
    onUpdate: ({ editor }) => {
      setNotice("");
      change({ body: editor.getHTML() });
    },
  });
  const post = item.blog_posts,
    status = stateOf(post),
    live = status === "Published",
    scheduled = status === "Scheduled";
  const words = editor?.getText().trim().split(/\s+/).filter(Boolean).length || 0;
  const warning = publishIssue(doc);
  function dismiss() {
    if (!busy) {
      setPopup(null);
      setError("");
    }
  }
  function releaseDialog() {
    const date = new Date(post?.published_at ?? Date.now());
    setLater(scheduled);
    setWhen(
      scheduled
        ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
        : "",
    );
    setPopup("publish");
  }
  async function commit() {
    const mode = popup === "withdraw" ? "unpublish" : later ? "schedule" : "publish";
    if (mode === "schedule" && !(Date.parse(when) > Date.now())) {
      setError("Choose a time in the future.");
      return;
    }
    setBusy(true);
    setError("");
    const ok = await persist(mode, mode === "schedule" ? new Date(when).toISOString() : undefined);
    setBusy(false);
    if (ok) {
      setPopup(null);
      setNotice(
        mode === "unpublish"
          ? "Moved to drafts"
          : mode === "schedule"
            ? "Scheduled for " + new Date(when).toLocaleString()
            : demo
              ? "Published in local preview"
              : "Published",
      );
    }
  }
  async function showPreview() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setPreview(await unwrap(api.previewArticle(doc.body)));
      setPopup("preview");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function pick(m: Media) {
    if (popup === "cover") {
      change({ cover: m.url, alt: "" });
      dismiss();
    } else {
      setImage(m);
      setAlt("");
      setPopup("alt");
    }
  }
  const errors = (issue || error) && <p role="alert">{error || issue}</p>;
  const submitText = live ? "Update" : scheduled ? "Review" : "Publish";
  return (
    <>
      <div className="editor-bar">
        <button
          className="back"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            if (await flush()) close();
            else setBusy(false);
          }}
        >
          <ArrowLeft /> Articles
        </button>
        <button
          className="save-state"
          disabled={busy || saving || !dirty}
          onClick={() => persist()}
          title="Save draft"
          aria-live="polite"
        >
          {saving ? (
            "Saving…"
          ) : issue && dirty ? (
            "Retry save"
          ) : dirty ? (
            "Save draft"
          ) : item.revision ? (
            <>
              <Check /> {demo ? "Saved locally" : "Saved"}
            </>
          ) : (
            "New draft"
          )}
        </button>
        <button className="btn" disabled={busy} onClick={showPreview}>
          <Eye /> Preview
        </button>
        <button className="btn hot" disabled={busy} onClick={releaseDialog}>
          {submitText} <ArrowUpRight />
        </button>
      </div>
      <div className="edit-grid">
        <div className="writing">
          <div className="writing-meta">
            <span className={"article-badge " + status}>{status}</span>
            {demo && <span>Local preview</span>}
            <small>
              {words} {words === 1 ? "word" : "words"} · {Math.max(1, Math.ceil(words / 200))} min
              read
            </small>
          </div>
          {!popup && errors}
          {notice && !dirty && (
            <p className="studio-note" role="status">
              {notice}
            </p>
          )}
          {post && (
            <p className="studio-note">
              {scheduled
                ? "Scheduled for " + new Date(post.published_at).toLocaleString() + ". "
                : ""}
              {post.revision !== item.revision || dirty ? "Private edits. " : null}Autosave keeps
              the {live ? "live" : "scheduled"} version unchanged.
            </p>
          )}
          <textarea
            className="article-title"
            rows={1}
            aria-label="Article title"
            value={doc.title}
            placeholder="Article title"
            maxLength={160}
            onChange={(e) => {
              const title = e.target.value;
              change({ title, ...(!custom && !post ? { slug: slugify(title) } : {}) });
            }}
          />
          {editor && (
            <Toolbar
              editor={editor}
              link={() => {
                setURL(editor.getAttributes("link").href || "");
                setPopup("link");
              }}
              image={() => setPopup("image")}
            />
          )}
          <EditorContent editor={editor} />
        </div>
        <div className="settings">
          <h2>
            <Settings2 /> Post settings
          </h2>
          <div className="cover-field">
            {doc.cover ? (
              <>
                <Cover src={doc.cover} alt={doc.alt} />
                <button
                  className="ico"
                  title="Remove cover"
                  onClick={() => change({ cover: "", alt: "" })}
                >
                  <X />
                </button>
                <label>
                  Cover description
                  <input
                    value={doc.alt}
                    placeholder="Describe your cover image"
                    maxLength={180}
                    onChange={(e) => change({ alt: e.target.value })}
                  />
                </label>
              </>
            ) : (
              <button className="add-cover" onClick={() => setPopup("cover")}>
                <ImagePlus /> Add cover image
              </button>
            )}
          </div>
          <label>
            Article URL{" "}
            <div className="slug-input">
              <span>/blog/</span>
              <input
                aria-label="Article URL"
                type="text"
                maxLength={100}
                placeholder="article-title"
                value={doc.slug}
                onChange={(e) => {
                  setCustom(true);
                  change({ slug: e.target.value.toLowerCase().replace(/\s/g, "-") });
                }}
                onBlur={() => {
                  if (slugify(doc.slug) !== doc.slug) change({ slug: slugify(doc.slug) });
                }}
              />
            </div>
          </label>
          <label>
            Summary
            <textarea
              maxLength={320}
              rows={4}
              value={doc.summary}
              placeholder="A short introduction for the blog listing"
              onChange={(e) => change({ summary: e.target.value })}
            />
          </label>
          <label>
            Tags
            <input
              value={tags}
              placeholder="Salesforce, Apex, LWC"
              onChange={(e) => {
                const value = e.target.value;
                const list = value
                  .split(",")
                  .map((v) => v.trim())
                  .filter(Boolean);
                if (list.length > 10 || list.some((tag) => tag.length > 32)) return;
                setTags(value);
                change({ tags: [...new Set(list)] });
              }}
            />
            <small>Separate up to 10 tags with commas.</small>
          </label>
          <details>
            <summary>Search &amp; sharing</summary>
            <label>
              SEO title
              <input
                value={doc.seoTitle}
                maxLength={100}
                placeholder={doc.title || "Uses article title"}
                onChange={(e) => change({ seoTitle: e.target.value })}
              />
            </label>
            <label>
              Meta description
              <textarea
                maxLength={200}
                rows={4}
                value={doc.seoDescription}
                placeholder={doc.summary || "Uses summary"}
                onChange={(e) => change({ seoDescription: e.target.value })}
              />
            </label>
          </details>
          {post && (
            <button className="withdraw" onClick={() => setPopup("withdraw")}>
              {live ? "Unpublish article" : "Cancel schedule"}
            </button>
          )}
        </div>
      </div>
      {popup === "preview" && (
        <Modal title="Article preview" wide close={dismiss}>
          <div className="reading">
            <h1>
              {doc.title || "Untitled article"}
              <span>.</span>
            </h1>
            <time className="post-date">
              {new Date(post?.published_at ?? item.edited_at).toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
                day: "numeric",
                timeZone: "UTC",
              })}
            </time>
            <Tags tags={doc.tags} />
            {doc.cover && <Cover src={doc.cover} alt={doc.alt} />}
            <article className="prose" dangerouslySetInnerHTML={{ __html: preview }} />
          </div>
        </Modal>
      )}
      {(popup === "cover" || popup === "image") && (
        <Modal title={popup === "image" ? "Insert image" : "Article cover"} close={dismiss} wide>
          <MediaLibrary api={api} pick={pick} demo={demo} />
        </Modal>
      )}
      {popup === "alt" && image && (
        <Modal title="Describe this image" close={dismiss}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (alt.trim()) {
                editor?.chain().focus().setImage({ src: image.url, alt: alt.trim() }).run();
                dismiss();
              }
            }}
          >
            <Cover src={image.url} alt={alt} />
            <label>
              Alternative text
              <input
                required
                maxLength={180}
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
              />
            </label>
            <button className="btn hot" disabled={!alt.trim()}>
              Insert image
            </button>
          </form>
        </Modal>
      )}
      {popup === "link" && editor && (
        <Modal title="Edit link" close={dismiss}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const link = new URL(url);
                if (!["https:", "http:", "mailto:"].includes(link.protocol)) throw new Error();
                const chain = editor.chain().focus().extendMarkRange("link");
                if (editor.state.selection.empty && !editor.isActive("link"))
                  chain
                    .insertContent({
                      type: "text",
                      text: url,
                      marks: [{ type: "link", attrs: { href: url } }],
                    })
                    .run();
                else chain.setLink({ href: url }).run();
                dismiss();
              } catch {
                setError("Enter a complete https, http or mailto link.");
              }
            }}
          >
            <label>
              URL
              <input
                value={url}
                placeholder="https://"
                onChange={(e) => setURL(e.target.value)}
                required
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="row-actions">
              {editor.isActive("link") && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    editor.chain().focus().extendMarkRange("link").unsetLink().run();
                    dismiss();
                  }}
                >
                  Remove link
                </button>
              )}
              <button className="btn hot">Apply link</button>
            </div>
          </form>
        </Modal>
      )}
      {popup === "publish" && (
        <Modal title={live ? "Update article" : "Publish article"} close={dismiss}>
          {demo && (
            <p className="demo-note">Local preview · This will only change your browser copy.</p>
          )}
          <p>
            <strong>{doc.title || "Untitled article"}</strong>
            <small>/blog/{doc.slug}</small>
          </p>
          {post && post.slug !== doc.slug && (
            <p role="alert">Changing this URL will break existing links to /blog/{post.slug}.</p>
          )}
          {!live && (
            <div className="release-kind">
              <button aria-pressed={!later} onClick={() => setLater(false)}>
                Publish now
              </button>
              <button aria-pressed={later} onClick={() => setLater(true)}>
                <CalendarClock /> Schedule
              </button>
            </div>
          )}
          {later && (
            <label>
              Publish time · {Intl.DateTimeFormat().resolvedOptions().timeZone}
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </label>
          )}
          {warning ? <p role="alert">{warning}</p> : errors}
          <button className="btn hot" disabled={busy || !!warning} onClick={commit}>
            {busy
              ? "Saving…"
              : live
                ? "Publish changes"
                : later
                  ? "Save schedule"
                  : "Publish article"}
          </button>
        </Modal>
      )}
      {popup === "withdraw" && (
        <Modal title={live ? "Unpublish article?" : "Cancel schedule?"} close={dismiss}>
          <p>This removes the public or scheduled version. Your working draft is kept.</p>
          {errors}
          <button className="btn danger" disabled={busy} onClick={commit}>
            Move to drafts
          </button>
        </Modal>
      )}
    </>
  );
}
