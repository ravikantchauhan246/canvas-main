import { useState, useEffect, useRef } from "react";
import { UploadCloud, ImagePlus, Trash2, Copy } from "lucide-react";
import { type BlogAPI, unwrap, errorMessage, Modal } from "./ui";
import type { Media } from "@/lib/blog/types";
export default function MediaLibrary({
  api,
  pick,
  demo,
}: {
  api: BlogAPI;
  pick?: (media: Media) => void;
  demo: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<Media[]>([]),
    [remove, setRemove] = useState<Media | null>(null);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(true);
  useEffect(() => {
    let here = true;
    unwrap(api.listMedia())
      .then((entries) => {
        if (here) setFiles(entries);
      })
      .catch((e) => setMessage(errorMessage(e)))
      .finally(() => setBusy(false));
    return () => {
      here = false;
    };
  }, [api]);
  async function upload(file: File) {
    if (!/^image\/(jpeg|webp|png|gif)$/.test(file.type) || file.size > 3145728) {
      setMessage("Use a JPG, PNG, WebP or GIF up to 3 MB.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.set("file", file);
      const image = await unwrap(api.uploadMedia(form));
      setFiles((list) => [image, ...list]);
      if (pick) pick(image);
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function destroy(item: Media) {
    setRemove(null);
    setBusy(true);
    try {
      await unwrap(api.deleteMedia(item.name));
      setFiles((list) => list.filter((f) => f.name !== item.name));
      setMessage("Image deleted.");
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="media-library">
      <div className="media-upload">
        <div>
          <ImagePlus />
          <div>
            <strong>{pick ? "Choose an image" : "Media library"}</strong>
            <p>
              {demo
                ? "Local files only · Up to 220 KB"
                : "Public images · JPG, PNG, WebP or GIF · Up to 3 MB"}
            </p>
          </div>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Upload image"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
        <button className="btn hot" disabled={busy} onClick={() => input.current?.click()}>
          <UploadCloud /> Upload
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {busy ? (
        <p>Loading…</p>
      ) : !files.length ? (
        <div className="nothing">No images yet. Upload your first cover or illustration.</div>
      ) : null}
      <div className="image-list">
        {files.map((f) => {
          const name = f.name.slice(37) || f.name;
          return (
            <div key={f.name}>
              <button
                className="pick-image"
                disabled={busy}
                onClick={async () => {
                  if (pick) return pick(f);
                  try {
                    await navigator.clipboard.writeText(f.url);
                    setMessage("Image link copied.");
                  } catch {
                    setMessage("Your browser blocked clipboard access.");
                  }
                }}
                title={pick ? "Insert " + name : "Copy link to " + name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" alt={name} src={f.url} />
                <span>
                  {!pick && <Copy size={15} />} {name}
                </span>
              </button>
              {!pick && (
                <button
                  className="ico"
                  aria-label={"Delete " + name}
                  disabled={busy}
                  onClick={() => setRemove(f)}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {remove && (
        <Modal title="Delete image?" close={() => setRemove(null)}>
          <p>This permanently removes the file. Any external links will stop working.</p>
          <button className="btn danger" onClick={() => destroy(remove)}>
            Delete image
          </button>
        </Modal>
      )}
    </div>
  );
}
