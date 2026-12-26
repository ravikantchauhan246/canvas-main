"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Keyboard,
  ChartNoAxesColumn,
  CheckCheck,
  ExternalLink,
  Eye,
  FileText,
  ImageIcon,
  LogOut,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Trash2,
} from "lucide-react";
import { fresh, stateOf, type Entry, type WorkingCopy, type Workspace } from "@/lib/blog/types";
import * as actions from "./actions";
import { Logo, Modal, dateText, errorMessage, unwrap, type BlogAPI } from "./ui";
import MediaLibrary from "./media";

const Editor = lazy(() => import("./editor"));
const PortfolioPanel = lazy(() => import("./portfolio/panel"));
const sections = [
  ["Articles", FileText],
  ["Media", ImageIcon],
  ["Insights", ChartNoAxesColumn],
  ["Experience", BriefcaseBusiness],
  ["Skills", Keyboard],
] as const;
type Section = (typeof sections)[number][0];
const filters = ["All", "Published", "Draft", "Scheduled"] as const;
type Mode = "connected" | "unconfigured" | "demo";

function Login({
  configured,
  initialError,
  enter,
}: {
  configured: boolean;
  initialError: string;
  enter: (workspace: Workspace) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(initialError);
  return (
    <div className="studio-login">
      <div>
        <Logo />
        <h1>
          {configured ? "Welcome back" : "Connect Supabase"}
          <span>.</span>
        </h1>
        {configured ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              setError("");
              try {
                enter(
                  await unwrap(actions.signIn(String(f.get("email")), String(f.get("password")))),
                );
              } catch (err) {
                setError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Email
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              Password
              <input type="password" name="password" autoComplete="current-password" required />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="btn hot" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"} <ArrowRight />
            </button>
          </form>
        ) : (
          <p>
            The blog studio is offline. Follow BLOG-SETUP.md in the repository to enable owner
            access.
          </p>
        )}
        <Link href="/blog">
          Back to blog <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}

function Insights({ entries }: { entries: Entry[] }) {
  const total = entries.reduce((v, e) => v + (e.blog_metrics?.views ?? 0), 0);
  const finishes = entries.reduce((v, e) => v + (e.blog_metrics?.finishes ?? 0), 0);
  const rate = (n: number, d: number) => (d ? Math.round((n / d) * 100) + "%" : "—");
  return (
    <div>
      <div className="insight-grid">
        <div>
          <Eye /> Article views<strong>{total.toLocaleString()}</strong>
        </div>
        <div>
          <BookOpen /> Reached the end<strong>{finishes.toLocaleString()}</strong>
        </div>
        <div>
          <CheckCheck /> Completion rate<strong>{rate(finishes, total)}</strong>
        </div>
      </div>
      <p className="studio-note">
        All time · A completion counts when a reader reaches the end after at least 15 seconds.
        Views include repeat visits.
      </p>
      <div className="insight-row caption">
        <span>Article</span>
        <span>Views</span>
        <span>Completion</span>
      </div>
      {entries
        .filter((e) => e.blog_metrics || stateOf(e.blog_posts) === "Published")
        .sort((a, b) => (b.blog_metrics?.views || 0) - (a.blog_metrics?.views || 0))
        .map((e) => (
          <div className="insight-row" key={e.id}>
            <strong>{e.content.title || "Untitled"}</strong>
            <span>{e.blog_metrics?.views || 0}</span>
            <span>{rate(e.blog_metrics?.finishes || 0, e.blog_metrics?.views || 0)}</span>
          </div>
        ))}
    </div>
  );
}

export default function Studio({ mode }: { mode: Mode }) {
  const demo = mode === "demo";
  const { resolvedTheme, setTheme } = useTheme();
  const [api, setApi] = useState<BlogAPI>(actions);
  const [ready, setReady] = useState(mode === "unconfigured");
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<WorkingCopy | null>(null);
  const [section, setSection] = useState<Section>("Articles");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All"),
    [search, setSearch] = useState("");
  const [removing, setRemoving] = useState<Entry | null>(null);
  useEffect(() => {
    if (mode === "unconfigured") return;
    let here = true;
    async function load() {
      try {
        const client = demo ? (await import("./demo")).demoAPI : actions;
        const data = await unwrap(client.loadWorkspace());
        if (here) {
          setApi(client);
          setWorkspace(data);
        }
      } catch (e) {
        if (here && errorMessage(e) !== "Sign in to continue.") setMessage(errorMessage(e));
      } finally {
        if (here) setReady(true);
      }
    }
    void load();
    return () => {
      here = false;
    };
  }, [mode, demo]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function clear() {
    setMessage("");
    setSearch("");
    setFilter("All");
  }
  function open(item: WorkingCopy) {
    clear();
    setEditing(item);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  if (!ready)
    return (
      <main className="studio" id="main">
        <div className="nothing">Opening studio…</div>
      </main>
    );
  if (!workspace)
    return (
      <main className="studio" id="main">
        {demo ? (
          <p role="alert">{message}</p>
        ) : (
          <Login
            configured={mode === "connected"}
            initialError={message}
            enter={(w) => {
              clear();
              setWorkspace(w);
            }}
          />
        )}
      </main>
    );

  const { entries, email } = workspace;
  const matches = entries.filter((e) =>
    [e.content.title, e.content.slug, ...e.content.tags]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const visible = matches.filter((e) => filter === "All" || stateOf(e.blog_posts) === filter);
  const theme = resolvedTheme === "dark" ? "light" : "dark";
  const portfolio = section === "Experience" || section === "Skills";
  if (editing)
    return (
      <main className="studio" id="main">
        <Suspense fallback={<div className="nothing">Opening editor…</div>}>
          <Editor
            key={editing.id}
            initial={editing}
            api={api}
            demo={demo}
            close={() => setEditing(null)}
            saved={(item) =>
              setWorkspace(
                (current) =>
                  current && {
                    ...current,
                    entries: [item, ...current.entries.filter((e) => e.id !== item.id)],
                  },
              )
            }
          />
        </Suspense>
      </main>
    );

  return (
    <main className="studio studio-layout" id="main">
      <aside className="studio-side">
        <Logo />
        <div className="studio-sections">
          {sections.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={section === name ? "page" : undefined}
              onClick={() => {
                clear();
                setSection(name);
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
        <div className="studio-utils">
          <a href={portfolio ? section === "Skills" ? "/#skills" : "/#work" : "/blog"} target="_blank" rel="noreferrer">
            {portfolio ? "View site" : "View blog"} <ArrowUpRight size={17} />
          </a>
          <button
            className="ico"
            title={"Switch to " + theme + " theme"}
            onClick={() => setTheme(theme)}
          >
            {theme === "light" ? <Sun /> : <Moon />}
          </button>
        </div>
        <div className="studio-account">
          <b>RC</b>
          <div>
            <strong>{demo ? "Local preview" : "Owner"}</strong>
            <small>{demo ? "This browser only" : email}</small>
          </div>
          {!demo && (
            <button
              disabled={busy}
              className="ico"
              title="Sign out"
              onClick={() =>
                run(async () => {
                  await unwrap(actions.signOut());
                  clear();
                  setSection("Articles");
                  setWorkspace(null);
                })
              }
            >
              <LogOut />
            </button>
          )}
        </div>
      </aside>
      <div className="studio-panel">
        <div className="studio-head">
          <div>
            <div className="studio-kicker">Ravikant Chauhan</div>
            <h1>
              {section}
              <span>.</span>
            </h1>
          </div>
          {section === "Articles" && (
            <button className="btn hot" disabled={busy} onClick={() => open(fresh())}>
              <Plus /> New article
            </button>
          )}
        </div>
        {demo && (
          <p className="demo-note">
            Local preview · Changes stay in this browser. Publishing is simulated.
          </p>
        )}
        {message && <p role="alert">{message}</p>}
        {portfolio ? (
          <Suspense fallback={<div className="nothing">Opening portfolio…</div>}>
            <PortfolioPanel key={section} section={section === "Experience" ? "experience" : "skills"} demo={demo} />
          </Suspense>
        ) : section === "Articles" ? (
          <>
            <div className="studio-tools">
              <div className="studio-filters">
                {filters.map((f) => (
                  <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f === "Draft" ? "Drafts" : f}
                    <span>
                      {f === "All"
                        ? matches.length
                        : matches.filter((e) => stateOf(e.blog_posts) === f).length}
                    </span>
                  </button>
                ))}
              </div>
              <div className="studio-search">
                <Search />
                <input
                  type="search"
                  placeholder="Search articles"
                  aria-label="Search articles"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button
                  className="ico"
                  disabled={busy}
                  title="Refresh articles"
                  onClick={() => run(async () => setWorkspace(await unwrap(api.loadWorkspace())))}
                >
                  <RefreshCw />
                </button>
              </div>
            </div>
            <div className="article-row caption">
              <span>Article</span>
              <span>Status</span>
              <span>Last edited</span>
              <span className="visually-hidden">Actions</span>
            </div>
            {!visible.length && (
              <div className="nothing">
                {search
                  ? "No matching articles."
                  : filter === "All"
                    ? "Start your first article."
                    : "No " + filter.toLowerCase() + " articles yet."}
              </div>
            )}
            {visible.map((item) => {
              const { id, content, blog_posts: post } = item;
              const title = content.title || "Untitled article",
                status = stateOf(post);
              const edit = () => run(async () => open(await unwrap(api.openArticle(id))));
              return (
                <div className="article-row" key={id}>
                  <button disabled={busy} onClick={edit} className="article-name">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span>{content.cover ? <img src={content.cover} alt="" /> : <FileText />}</span>
                    <div>
                      <strong>{title}</strong>
                      <small>{content.slug ? "/blog/" + content.slug : "No URL yet"}</small>
                    </div>
                  </button>
                  <div>
                    <span className={"article-badge " + status}>{status}</span>
                    {post && status === "Scheduled" && (
                      <small>{new Date(post.published_at).toLocaleString()}</small>
                    )}
                    {post && item.revision !== post.revision && <small>Private edits</small>}
                  </div>
                  <time>{dateText(item.edited_at)}</time>
                  <div className="row-actions">
                    {!demo && post && status === "Published" && (
                      <a
                        className="ico"
                        title="View published post"
                        target="_blank"
                        rel="noreferrer"
                        href={"/blog/" + post.slug}
                      >
                        <ExternalLink />
                      </a>
                    )}
                    <button disabled={busy} className="ico" title={"Edit " + title} onClick={edit}>
                      <Pencil />
                    </button>
                    <button
                      disabled={busy}
                      className="ico"
                      title={"Delete " + title}
                      onClick={() => setRemoving(item)}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        ) : section === "Media" ? (
          <MediaLibrary api={api} demo={demo} />
        ) : (
          <Insights entries={entries} />
        )}
      </div>
      {removing && (
        <Modal title="Delete article?" close={() => setRemoving(null)}>
          <p>
            “{removing.content.title || "Untitled article"}” and any published version will be
            permanently deleted.
          </p>
          <button
            className="btn danger"
            onClick={() =>
              run(async () => {
                setRemoving(null);
                await unwrap(api.deleteArticle(removing.id, removing.revision));
                setWorkspace({
                  ...workspace,
                  entries: entries.filter((e) => e.id !== removing.id),
                });
              })
            }
          >
            Delete article
          </button>
        </Modal>
      )}
    </main>
  );
}
