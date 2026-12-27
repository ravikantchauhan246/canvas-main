# Ravikant Chauhan — portfolio

React 19 and Next.js 16 website with an interactive Three.js CRT monitor, GSAP motion, a downloadable résumé, and a Supabase blog with a Tiptap editor and a Markdown fallback.

## Run locally

Use Node.js 22.13+ and pnpm 9.15.9. Node.js 24 was used for validation.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

The development server uses port 3000. Fonts are bundled from Fontsource. The site needs no external font service or local font override.

```sh
pnpm run lint
pnpm run typecheck
pnpm test
pnpm run build
pnpm run start
```

Stop the development server before starting production on the same port.

## Explore RC-01

Tap the glass or choose **Apps** for Profile, Terminal, Scope and Debug. Drag across the case to rotate it. Pull the orange cable and release it to see its motion on Scope. Expand the monitor to pinch or scroll to zoom, enable sound or open the interaction guide.

With the monitor focused, press **A** for apps, **1–4** to choose one, **W** to pluck the wire, **Space** to pause or **?** for the full guide. The terminal accepts a fixed set of local commands. Type `help` to list them. Build output is simulated.

`pnpm test` checks cable physics, including anchored ends, settling and consistency across frame rates. It also checks blog permissions, draft isolation, publishing, HTML sanitization and validation.

## Explore the desk

Pull the pass, clip or orange strap in any direction. Release to let it bounce back, or catch it during the swing. Tap the card or press Enter to flip it and see the portfolio QR code. Replay the printer feed to see work and education. Drag around the skill dial clockwise to move forward or counterclockwise to go back. Each full turn advances ten positions. Additional skills use new keyboard banks. Pluck the orange cable or drag it and release. The keypad and arrow keys also select skills. Reduced motion shows the complete receipt immediately and skips movement effects.

The blog disk loads the latest published article from `/api/blog/latest` as it approaches the viewport. Open it to read the article in place, or follow **All articles** to `/blog`. Press Escape to close the reader. Both views use the same public data and article renderer. If there is no latest article, the disk links to the archive.

## Update content

- Edit `src/data/resume.tsx` for contact, profile and education details. Keep the legacy example projects and hackathons hidden. The generated PDF lives at `/resume.pdf`. Review its layout after changing the text.
- Manage roles and skills at `/admin` after [one-time portfolio setup](PORTFOLIO-SETUP.md). The monitor and résumé use published data. The original data in `src/data/portfolio.json` provides a fallback. The pass QR code in `public/portfolio-qr.svg` points to https://ravikantchauhan.tech.
- Open `/admin` to manage articles. Follow [Blog Studio setup](BLOG-SETUP.md) for Supabase and Vercel. Without configuration, the public blog reads `content/*.mdx`, and `pnpm dev` offers a browser-only demo.
- The contact form uses the existing Web3Forms destination. Exercise submissions with a mocked endpoint during development. The typewriter accepts native input and key taps. It feeds out the letter only on a successful response and keeps the draft for retries.
- The monitor lives in `src/components/monitor.tsx` and `src/lib/monitor/`. Supported browsers render the scene in a worker. Other browsers use the same scene on the main thread. Keep the light and dark `public/rc-01*.webp` posters in sync with the initial view at 1100px and the mobile render at 760px. These stills appear during loading and when WebGL 2 is unavailable. Update `public/portfolio.png` if the hero design changes.

See [the design prompt](CODEX-DESIGN-PROMPT.md) for the full brief and browser checks.

## Google Search Console

The public title, description and profile data are defined in `src/lib/seo.ts`. The sitemap at [ravikantchauhan.tech/sitemap.xml](https://ravikantchauhan.tech/sitemap.xml) reads the same public posts as the blog on every request. Publishing, scheduling or unpublishing an article needs no sitemap edit. The article editor’s SEO title and description override its public heading and summary in search metadata.

1. In [Search Console](https://search.google.com/search-console/), add the **Domain** property `ravikantchauhan.tech`. Copy the verification TXT record Google provides.
2. Add it as a **new** TXT record at the root of the domain in the DNS provider’s dashboard. Use `@` or an empty name according to the provider. Keep all existing records. Select **Verify** in Search Console once DNS has updated. Leave the verification record in place.
3. Open **Sitemaps**, submit `https://ravikantchauhan.tech/sitemap.xml`, then use **URL Inspection** to test the homepage and request indexing. Check **Performance** for impressions, clicks and queries as data arrives.

Domain verification needs no app configuration. If DNS access is unavailable, add the **URL prefix** property `https://ravikantchauhan.tech/`, select the HTML tag method, and set `GOOGLE_SITE_VERIFICATION` in Vercel Production to just the tag’s `content` value. Redeploy before verifying and leave the variable set.
