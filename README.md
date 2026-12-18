# Deepika Dubey's Product Portfolio

This is Deepika's product portfolio. No framework, no build step, just HTML, CSS, and JavaScript served straight from GitHub Pages.

**Live site:** https://dubey1209.github.io/DeepikaDubey_ProductPortfolio/

## What's inside

- `index.html`: The main portfolio with hero, about, case studies, design and technical projects, skills, experience, writing, fun facts, and contact.
- `my-story.html`: A separate narrative page styled as an interactive flip-book.
- `404.html`: A self-contained fallback page for unknown paths that shares no CSS with the rest of the site.

## Running it locally

Serve the repo locally rather than opening the HTML files directly so relative paths and `fetch` calls work:

```bash
npm run serve          # http://localhost:4173
python -m http.server 8000
```

## How the CSS works

Three stylesheets load in strict order: `base.css`, then `atelier.css`, then `motion.css`. Do not reorder them. `base.css` holds the reset and older base styles, `atelier.css` defines the current visual identity and design tokens in `:root`, and `motion.css` handles animations and scroll effects. Later files intentionally override earlier ones.

## How the JavaScript is organized

All scripts are deferred so the page paints fast:

- `portfolio-lock.js`: Runs the front-door lock screen on `index.html` and remembers unlock state for the session.
- `script.js`: Handles the mobile nav drawer, dropdowns, smooth scrolling, experience accordion, work modal, and certificate stack.
- `theme-toggle.js`: Switches between light and dark mode and saves the visitor's preference.
- `motion.js`: Drives scroll reveals and hover interactions using GSAP and Lenis.
- `case-reel.js`: Turns the project sections on `index.html` into drifting card rows you can hover or flick.
- `contact-form.js`: Submits contact messages through FormSubmit, with EmailJS as a fallback.
- `mascot.js`: Powers the interactive cartoon of Deepika in the hero.
- `story-book.js`: Runs the flip-book pages and chapter stickers on `my-story.html`.

## External dependencies

Third-party libraries live in `vendor/` so a CDN hiccup never breaks the site:

- `GSAP` + `ScrollTrigger` (3.12.7): Scroll animations and transitions on both pages.
- `Lenis` (1.1.20): Smooth scrolling on both pages.
- `page-flip` (2.0.7): Flip-book page turns on `my-story.html` only.
- `@emailjs/browser` (4): Loaded from CDN only if FormSubmit fails on the contact form.

## Cache busting

Every stylesheet, script, and mascot sheet shares one `?v=` query token (currently `20261201`). Whenever you edit CSS, JS, or mascot art, bump that token in both `index.html` and `my-story.html` so returning visitors get the new files together. If you ship twice in one day, add a suffix like `-2`.

## Images

Keep the original `.jpeg` or `.png` source images alongside the generated `.webp` files the site serves. After adding or replacing an image, run `node tools/optimize-images.mjs` to regenerate the `.webp` versions (or pass `--report` to inspect without writing). Commit both the source and the `.webp`.

## Contact form and lock screen services

The contact form (`contact-form.js`) sends through FormSubmit with EmailJS as a fallback, and the lock screen (`portfolio-lock.js`) sends background visitor notifications through FormSubmit with Formcarry as a fallback. These are public client-side IDs by design, not secrets, so rate limiting and spam protection should be managed in their respective dashboards.

## Running tests

Install dependencies once with `npm install` and `npx playwright install chromium`, then run:

```bash
npm run test:visual       # compares full-page screenshots across 25 scenarios against tests/baseline/
npm run baseline          # updates tests/baseline/ when visual changes are intentional
npm run computed:save     # saves a before-snapshot of computed CSS properties
npm run computed          # checks if any computed CSS property changed after an edit
```

## Meet the mascot

The hero features an interactive cartoon of Deepika that follows your cursor, blinks, reacts when you poke her, and shares little product thoughts while you browse. Her 3x3 sprite sheets and face masks live in `mascots/`, built from raw art in `tools/mascot-src/`. If you ever redraw her, drop in the new raw sheets and run `node tools/build-mascot.mjs` to rebuild the `.webp` sheets without touching `mascot.js` or CSS.

## Refactor status

The site is mid-way through a CSS cleanup to keep it easy to maintain without adding a build step. Phases 0, 1, and 2 are done (baselines, WebP images, cache-busting, and `:root` design tokens). Phase 3 is in progress: the five original stylesheets are merged into three and `base.css` has been pruned, with `atelier.css` and `motion.css` still to probe. Next up are Phase 4 (unifying breakpoints), finishing Phase 5 (easier content editing, with nav/footer sync via `tools/sync-shared.mjs` already done), and Phase 6 (deciding the long-term future of the lock screen).
