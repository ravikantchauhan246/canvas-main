import type { Metadata, MetadataRoute } from "next";
import type { Portfolio } from "./portfolio";

export const site = {
  name: "Ravikant Chauhan",
  url: "https://ravikantchauhan.tech",
  location: "Pune, India",
  description:
    "Explore Ravikant Chauhan’s Salesforce work with Apex and Lightning Web Components (LWC). View his experience, download his résumé or get in touch.",
} as const;

export const socialProfiles = {
  GitHub: "https://github.com/ravikantchauhan246",
  LinkedIn: "https://www.linkedin.com/in/ravikantchauhan2002/",
} as const;

export const homeTitle = `${site.name} | Salesforce Developer in Pune`;
export const author = {
  "@type": "Person",
  "@id": `${site.url}/#person`,
  name: site.name,
  url: site.url,
};

export function pageMetadata({
  title,
  description,
  path,
  publishedAt,
  image,
  alt,
  tags,
}: {
  title: string;
  description: string;
  path: string;
  publishedAt?: string;
  image?: string;
  alt?: string;
  tags?: string[];
}): Metadata {
  const url = site.url + path;
  const images = image
    ? [{ url: new URL(image, site.url).href, alt }]
    : [{ url: "/portfolio.png", width: 1200, height: 630, alt: homeTitle }];
  const social = { title, description, images };
  return {
    title,
    description,
    keywords: tags,
    authors: [{ name: site.name, url: site.url }],
    alternates: { canonical: url },
    openGraph: {
      ...social,
      url,
      siteName: site.name,
      locale: "en_IN",
      ...(publishedAt
        ? { type: "article", publishedTime: publishedAt, authors: [site.url], tags }
        : { type: "website" }),
    },
    twitter: { ...social, card: "summary_large_image" },
  };
}

export function profileSchema({ skills, experience }: Portfolio) {
  const current = experience.find((job) => !job.end);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: homeTitle,
    url: site.url,
    isPartOf: { "@type": "WebSite", name: site.name, url: site.url },
    mainEntity: {
      ...author,
      description: "Software developer specializing in Salesforce, Apex and Lightning Web Components.",
      homeLocation: { "@type": "Place", name: site.location },
      sameAs: Object.values(socialProfiles),
      knowsAbout: skills.map((skill) => skill.name),
      jobTitle: current?.title,
      worksFor: current && { "@type": "Organization", name: current.company },
    },
  };
}

export function sitemapEntries(
  posts: { slug: string; metadata: { publishedAt: string } }[],
): MetadataRoute.Sitemap {
  // Supabase enforces publication time. Check it here too for local MDX posts.
  const now = Date.now();
  return [
    { url: site.url },
    { url: `${site.url}/blog` },
    ...posts
      .filter(({ metadata }) => Date.parse(metadata.publishedAt) <= now)
      .map(({ slug }) => ({ url: `${site.url}/blog/${encodeURIComponent(slug)}` })),
  ];
}
