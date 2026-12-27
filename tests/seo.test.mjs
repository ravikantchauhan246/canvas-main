import test from "node:test";
import assert from "node:assert/strict";
import {
  author,
  homeTitle,
  pageMetadata,
  profileSchema,
  site,
  sitemapEntries,
} from "../src/lib/seo.ts";

test("the sitemap lists only public pages and articles that have gone live", (t) => {
  const post = (slug, publishedAt) => ({ slug, metadata: { publishedAt } });
  const published = post("bulk-apex", "2025-01-01");
  const scheduled = post("date-validation", "2026-01-02T00:00:00Z");
  const undated = post("draft", "");
  const index = [{ url: site.url }, { url: site.url + "/blog" }];
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-01-01") });
  assert.deepEqual(sitemapEntries([]), index);
  assert.deepEqual(sitemapEntries([published, scheduled, undated]), [
    ...index,
    { url: site.url + "/blog/bulk-apex" },
  ]);
  t.mock.timers.tick(86_400_000);
  assert.deepEqual(sitemapEntries([scheduled]), [
    ...index,
    { url: site.url + "/blog/date-validation" },
  ]);
});

test("homepage and blog have distinct canonical and social URLs", () => {
  for (const [path, title] of [["/", homeTitle], ["/blog", "Blog"]]) {
    const meta = pageMetadata({ path, title, description: "Profile" });
    const canonical = site.url + path;
    assert.equal(meta.alternates.canonical, canonical);
    assert.equal(meta.openGraph.url, canonical);
    assert.equal(meta.openGraph.type, "website");
    assert.equal(meta.twitter.title, title);
    assert.equal(meta.twitter.images[0].url, "/portfolio.png");
  }
});

test("article metadata carries the editor's title, cover and publication date", () => {
  const post = {
    title: "Apex for imports",
    path: "/blog/apex-for-imports",
    publishedAt: "2026-01-01",
    description: "Query Accounts once per batch.",
    image: "/accounts.png",
    alt: "Account lookup",
  };
  const meta = pageMetadata(post);
  assert.equal(meta.openGraph.type, "article");
  assert.equal(meta.openGraph.publishedTime, post.publishedAt);
  assert.equal(meta.openGraph.url, site.url + post.path);
  assert.equal(meta.authors[0].url, author.url);
  for (const card of [meta.openGraph, meta.twitter]) {
    assert.equal(card.title, post.title);
    assert.equal(card.description, post.description);
    assert.deepEqual(card.images, [{ url: site.url + post.image, alt: post.alt }]);
  }
});

test("the public profile points directly to GitHub and LinkedIn", () => {
  const { mainEntity } = profileSchema({ experience: [], skills: [] });
  assert.deepEqual(mainEntity.sameAs, [
    "https://github.com/ravikantchauhan246",
    "https://www.linkedin.com/in/ravikantchauhan2002/",
  ]);
});

test("profile uses the public skills and never claims a past job as current", () => {
  const past = { title: "Past role", company: "Former employer", end: "2025-02" };
  const current = { title: "Consultant", company: "Current employer", end: "" };
  const skills = [{ name: "Apex" }];
  const { mainEntity } = profileSchema({ experience: [past, current], skills });
  assert.equal(mainEntity["@id"], author["@id"]);
  assert.equal(mainEntity.worksFor.name, current.company);
  assert.equal(mainEntity.jobTitle, current.title);
  assert.deepEqual(mainEntity.knowsAbout, ["Apex"]);
  const previous = profileSchema({ experience: [past], skills });
  assert.equal(previous.mainEntity.worksFor, undefined);
  assert.equal(previous.mainEntity.jobTitle, undefined);
});
