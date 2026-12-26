"use server";

import { revalidatePath, updateTag } from "next/cache";
import { session } from "@/lib/blog/supabase";
import type { Result } from "@/lib/blog/types";
import { logoBase, portfolioTag } from "@/lib/public-portfolio";
import { validate, type Change, type Item } from "@/lib/portfolio";

type Client = Awaited<ReturnType<typeof session>>;
const setup =
  "Run supabase/portfolio.sql in your existing Supabase project, then retry.";
const conflict =
  "This list changed in another tab. Copy unsaved changes before reloading.";
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

async function owner<T>(
  perform: (db: Client) => Promise<Result<T>>,
): Promise<Result<T>> {
  try {
    const db = await session();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user || (await db.rpc("is_blog_owner")).data !== true)
      return { error: "Sign in with the studio owner account." };
    return await perform(db);
  } catch {
    return {
      error:
        "Couldn't reach the portfolio. Check your connection and try again.",
    };
  }
}

export async function loadPortfolio() {
  return owner<{ items: Item[]; logoBase: string }>(async (db) => {
    const { data, error } = await db
      .from("portfolio_entries")
      .select("id,section,draft,published,archived,revision,edited_at,history")
      .order("position")
      .order("id");
    if (error)
      return {
        error: ["PGRST205", "42P01"].includes(error.code)
          ? setup
          : "Couldn't read portfolio entries. Check owner access and the portfolio migration.",
      };
    return { data: { items: data as Item[], logoBase } };
  });
}

export async function changePortfolio(change: Change) {
  return owner<boolean>(async (db) => {
    if (!change || !["experience", "skills"].includes(change.section))
      return { error: "Invalid section." };
    let result;
    if (change.action === "order") {
      if (
        ![change.before, change.after].every(
          (list) => Array.isArray(list) && list.every((id) => uuid.test(id)),
        )
      )
        return { error: "Invalid order." };
      result = await db.rpc("order_portfolio_entries", {
        area: change.section,
        old_order: change.before,
        new_order: change.after,
      });
    } else {
      if (
        !uuid.test(change.id) ||
        !Number.isSafeInteger(change.revision) ||
        change.revision < 0 ||
        ![
          "draft",
          "publish",
          "archive",
          "restore",
          "unpublish",
          "delete",
        ].includes(change.action)
      )
        return { error: "Invalid change." };
      let document = null;
      if (change.action === "draft" || change.action === "publish") {
        try {
          document = validate(
            change.section,
            change.content,
            change.action === "publish",
          );
        } catch (e) {
          return {
            error: e instanceof Error ? e.message : "Check your entries.",
          };
        }
      }
      result = await db.rpc("save_portfolio_entry", {
        entry_id: change.id,
        area: change.section,
        expected_revision: change.revision,
        operation: change.action,
        document,
      });
    }
    if (result.error) {
      if (["revision_conflict", "invalid_state"].includes(result.error.message))
        return { error: conflict };
      return {
        error:
          result.error.code === "PGRST202"
            ? setup
            : "Couldn’t save. Refresh the list and try again.",
      };
    }
    if (["publish", "unpublish", "order", "archive"].includes(change.action)) {
      updateTag(portfolioTag);
      revalidatePath("/");
      revalidatePath("/resume.pdf");
    }
    return { data: true };
  });
}

export async function uploadLogo(form: FormData) {
  return owner<string>(async (db) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size > 1048576)
      return { error: "Choose an image up to 1 MB." };
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const starts = (...prefix: number[]) =>
      prefix.every((v, i) => bytes[i] === v);
    const type = starts(255, 216, 255)
      ? "jpeg"
      : starts(137, 80, 78, 71, 13, 10, 26, 10)
        ? "png"
        : starts(82, 73, 70, 70) &&
            String.fromCharCode(...bytes.slice(8)) === "WEBP"
          ? "webp"
          : "";
    if (!type || file.type !== "image/" + type)
      return { error: "Choose a PNG, JPEG or WebP file." };
    const name = crypto.randomUUID() + "." + type;
    const { error } = await db.storage
      .from("portfolio-logos")
      .upload(name, file, { contentType: file.type, upsert: false });
    if (error)
      return { error: "Upload failed. Check the portfolio-logos bucket." };
    return { data: name };
  });
}
