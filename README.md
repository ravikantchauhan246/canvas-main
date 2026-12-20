# Ravikant Chauhan — portfolio

React 19 and Next.js 16 website with a Three.js sculpture gallery, GSAP motion, a downloadable résumé, and a Markdown blog.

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
pnpm run build
pnpm run start
```

Stop the development server before starting production on the same port.

## Update content

- Edit `src/data/resume.tsx` for the portfolio, profile links and PDF data. Keep the legacy example projects and hackathons hidden. The generated PDF lives at `/resume.pdf`. Review its layout after changing the text.
- Put blog posts in `content/` as Markdown with a `.mdx` extension. Follow `hello-world.mdx` for the title, publication date and summary fields.
- The contact form uses the existing Web3Forms destination. Exercise submissions with a mocked endpoint during development. The avatar uses GitHub with an initials fallback.
- The scene lives in `src/lib/sculpture.ts`. Keep `public/study-0.webp` through `public/study-2.webp` in sync with each paused pose. The site serves these files when WebGL is unavailable. Update `public/portfolio.png` if the hero design changes.

See [the design prompt](CODEX-DESIGN-PROMPT.md) for the full brief and browser checks.
