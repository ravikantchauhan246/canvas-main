// Like the article demo, this is browser-only and never writes to Supabase.
import seed from "@/data/portfolio.json";
import type { Change, Item, Section } from "@/lib/portfolio";

const key = "rc-portfolio-demo-1";
export function examples(): Item[] {
  const saved = localStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  const items = (Object.keys(seed) as Section[]).flatMap((section) =>
    seed[section].map((draft) => ({
      section,
      draft,
      published: draft,
      id: crypto.randomUUID(),
      revision: 1,
      archived: false,
      history: [],
      edited_at: new Date().toISOString(),
    })),
  );
  localStorage.setItem(key, JSON.stringify(items));
  return items;
}
export function simulate(change: Change) {
  let items = examples();
  const conflict = new Error(
    "Portfolio changed. Reload the list before editing.",
  );
  if (change.action === "order") {
    const rows = items.filter(
      (item) => item.section === change.section && !item.archived,
    );
    if (rows.map((item) => item.id).join() !== change.before.join())
      throw conflict;
    items = [
      ...items.filter((item) => !rows.includes(item)),
      ...change.after.map((id) => rows.find((item) => item.id === id)!),
    ];
  } else {
    const previous = items.find((item) => item.id === change.id);
    if ((previous?.revision ?? 0) !== change.revision) throw conflict;
    const { action, content, section, id } = change;
    const edited_at = new Date().toISOString();
    if (action === "delete") items = items.filter((item) => item.id !== id);
    else if (!previous && content)
      items.push({
        id,
        section,
        draft: content,
        published: action === "publish" ? content : null,
        revision: 1,
        archived: false,
        history: [],
        edited_at,
      });
    else if (previous) {
      if (
        content &&
        JSON.stringify(previous.draft) !== JSON.stringify(content)
      ) {
        previous.history = [
          {
            revision: previous.revision,
            saved: previous.edited_at,
            content: previous.draft,
          },
          ...previous.history,
        ].slice(0, 15);
        previous.draft = content;
      }
      if (action !== "draft")
        previous.published = action === "publish" ? previous.draft : null;
      previous.archived = action === "archive";
      previous.edited_at = edited_at;
      previous.revision++;
    }
  }
  localStorage.setItem(key, JSON.stringify(items));
}
