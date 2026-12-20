# Ravikant Chauhan · Portfolio design brief for Codex

Use this as an implementation prompt in the portfolio repository.

## Your assignment

Act as a senior frontend engineer, interaction designer and art director. Build a complete production-ready React portfolio for Ravikant Chauhan. Open the repository, inspect its actual content and routes, implement the experience, then test and refine it in a browser. The main audience is a recruiter or engineering manager who has about ten seconds to decide whether to keep reading.

The first screen should introduce Ravikant by name and role, with direct access to his experience, résumé and contact information. The memorable visual is a kinetic copper sculpture that visitors can pick up and turn.

## Protect the facts

- Use `src/data/resume.tsx` and `content/` as the source of truth. Preserve all existing work, education, dates, descriptions, links, contact methods already visible on the site, avatar, blog posts and post URLs. Use https://ravikantchauhan.tech as the canonical origin.
- Ravikant is a software developer based in Pune, India. His current entry is Associate Software Developer at Jade Global, onsite, August 2025 to present. He works on Salesforce applications using Lightning Web Components (LWC) and Apex. Keep his Bachelor of Engineering in Computer Science at Savitribai Phule Pune University, 2021–2025.
- Display Apex, LWC, React, Next.js, TypeScript, Node.js, Postgres, Docker, Java and C++. Preserve GitHub, LinkedIn, X and email. Respect the existing visibility of private contact fields.
- The repository includes disabled projects and hackathons inherited from a template. Leave them unpublished. Never invent client names, metrics, seniority, certifications, project ownership, testimonials or availability. If the repository has since been updated, prefer the owner's latest verified data.

## Art direction

Imagine the opening spread of a Swiss design annual photographed in a product studio. Warm ivory paper (#fbf9f5), charcoal ink (#1d1917), burnt orange (#c93e14) and just enough soft apricot light around the object to give it space. Use self-hosted Inter Variable for text and JetBrains Mono for small numbered details. Give the type generous space. Use hairlines to divide sections. Avoid a grid of unrelated cards, ornamental badges, generic stock imagery, ambient particles, big gradient text, fake terminals and loading sequences.

- At 1440 × 900 use roughly 7.5% side margins, a restrained 96px header and a single-screen hero. Place a custom slanted RC monogram with a burnt orange full stop at the left. Center Home, About, Experience, Skills and Blog with a tiny burnt orange dot marking the current destination. At right, add a theme toggle and a black “Let’s talk ↗” pill. Keep the header quiet and legible as content passes underneath.
- Give the left column 46% of the content width. Start with a short burnt orange line and a tracked uppercase “Software Developer” label. Set “Ravikant” and “Chauhan.” on separate lines in a single real H1. Use roughly 8.4vw type, weight 600, tight spacing and a burnt orange period. Check letter pairs for collisions.
- Place the actions directly below the name. Keep employer and technology details in the profile and experience sections. Add a burnt orange “View experience ↓” button and an outlined “Résumé” download with a clean line icon. Keep the copy readable before JavaScript loads.
- Use the right half for a large floating, sculptural trefoil. No frame around it. Along the bottom, align the three social icons and a separated Pune location link at left with a pause control, a fine 01—03 progress indicator and circular previous/next controls at right.
- Make dark mode feel like the same object photographed against charcoal velvet. Tune the ink, muted text, outlines and focus states independently.

## Signature interaction

Use Three.js to construct the artwork from original geometry. Sweep a rounded, flattened rectangular cross section along a smooth closed knot. Twist the cross section as it travels, with evenly spaced fine ribs wrapping across its surface. Give it the feel of lacquered copper metal. Use broad studio highlights, deep oxblood contact shadows where strands cross, crisp golden edges and a diffuse shadow underneath. Keep the outer silhouette and interior openings clear. Two alternate studies should explore a folded infinity loop and an undulating ring.

Let the sculpture breathe with a slow, small rotation. Horizontal touch drags and mouse drags should rotate it. Preserve vertical page scrolling. Give the alternate studies clear buttons, a counter and a short GSAP transition. Make pause and reduced-motion preferences work. Render a real still of each design as a local fallback while loading or without WebGL. An unsupported browser should still let the visitor switch studies.

Use GSAP and ScrollTrigger for a short staggered text entrance, subtle depth on scroll and a single restrained reveal per section. Keep native scrolling and immediate anchor navigation. No pinned scroll traps, forced cursor replacements, scroll hijacking or mandatory intros. Pause rendering offscreen and in background tabs, cap the drawing buffer and release GPU resources and listeners on unmount.

## Recruiter journey

1. About — introduce Ravikant in his own words with a portrait, initials fallback, and a link to his writing.
2. Experience — give employer, exact title, dates, location and full responsibilities clear typographic hierarchy. Follow with university, degree and graduation dates. Make the company and school links real. Offer a second résumé download here.
3. Skills — use a numbered two-column type specimen with thin dividers. Keep it easy to scan. Avoid fictional proficiency bars.
4. Contact — pair a prominent “Let’s talk.” with a direct email link, social profiles, and the existing Web3Forms integration. Provide visible labels, validation, progress, retry, failure and success states. Preserve the draft on failure. End with a back-to-top link.
5. Blog — carry the identity through the index and every article. Preserve Markdown tables, code highlighting, publication dates, SEO metadata and real 404 handling.
6. Résumé — provide a one-page, selectable-text PDF based on the same data. If the owner supplies an official PDF, prefer it. Check the download and inspect the rendered document.

## Implementation and acceptance

Use modern React with TypeScript and Next.js App Router. Update compatible stable dependencies and lockfiles. Render profile text, links, blog and metadata on the server. Keep the animation and interactive controls in small client components. Dynamically load Three.js. Use local font files and a branded favicon and sharing image. Preserve visible keyboard focus and meaningful link text.

On a phone, put the role, name and both actions above the art. Keep breathing room around the buttons and sculpture, then align socials and controls without overflow. Use a keyboard-friendly collapsible menu. Check at 320, 390, 768, 1024, 1366 and 1440 pixels, including short laptop viewports.

Run the frozen install, lint, TypeScript check and production build. Start the production server. Confirm that all links, mobile navigation, theme switching, keyboard access, reduced motion, WebGL fallback, drag, pause, three studies, PDF and blog work. Mock form responses for validation. Never send a test message to the owner. Inspect desktop and mobile screenshots and correct any clipping, weak contrast or distracting movement. Report the files changed, checks run, and anything still unverified. Leave deployment to the owner.
