# MindForge AI

**Turn imagination into action.**

MindForge AI is a fully client-side web app that takes a raw idea — a thought, a problem, a wild invention — and forges it into a structured, actionable project blueprint: a problem statement, a solution, a roadmap, build requirements, challenges, creative extensions, feasibility estimates, and a task checklist.

There is no backend and no real AI API. Everything runs in the browser using a rule-based idea engine written in vanilla JavaScript, and all data is saved locally with `localStorage`.

---

## Features

- **Idea input ("the crucible")** — a glowing textarea with a live character counter and a `Ctrl/Cmd + Enter` shortcut to forge.
- **Idea starters** — one-click category chips (Build a Robot, Create a Website, Start a Business, etc.) and a "✨ Surprise Me" random-challenge button.
- **Rule-based idea engine** — scans the idea text for keywords and classifies it into one of six categories (Robotics, Website & Software, Business, Environment, Education, Science), or falls back to a general-purpose blueprint. Every idea gets a **deterministic** set of scores and content — the same idea text always forges the same blueprint, but different ideas produce genuinely different results.
- **Full project blueprint**, including:
  - Idea overview and "what makes this interesting"
  - Problem / solution / who-it-helps
  - Build requirements (hardware, software, skills, materials, knowledge — only what's relevant to the category)
  - A 7-step interactive roadmap (Understand → Research → Design → Build → Test → Improve → Launch) with expandable steps and a "Mark Complete" checkbox
  - Live progress bar with a confetti celebration at 100%
  - "What Could Go Wrong?" challenge cards (click to reveal a solution)
  - "Push Your Idea Further" — four evolution levels (Original → Smarter → Bigger → Future Vision)
  - "What If We Went Further?" — a button that reveals a fresh set of provocative questions and answers
  - "Reality Check" — five animated circular gauges (Feasibility, Cost, Time, Impact, Scalability)
  - A mission checklist you can check off, delete from, and add your own tasks to
- **Idea Vault** — save projects to `localStorage`, search them, reopen them with full state restored, or delete them. Includes a designed empty state.
- **Download Blueprint** — exports the full plan as a plain-text file, no backend required.
- **Share My Idea** — uses the native Web Share API where available, and falls back to copying a summary to the clipboard.
- **Dark and light themes**, intentionally designed (not a simple color inversion), saved to `localStorage`.
- **Toast notifications** for saves, deletes, task actions, downloads, shares, and theme changes.
- Fully responsive (desktop → mobile, with a hamburger menu and a stacked, vertical layout), accessible (semantic HTML, labeled inputs, visible focus states, keyboard support), and respects `prefers-reduced-motion`.
- Graceful error handling: works without `localStorage`, falls back to clipboard when the Share API is unavailable, and never crashes the page on a small failure.

---

## Getting started

No build step, no dependencies, no server required.

1. Download or clone the three files (`index.html`, `style.css`, `script.js`) into the same folder.
2. Open `index.html` directly in a browser.

That's it — the whole app runs client-side.

> **Note:** the page links Google Fonts (Space Grotesk, Inter, JetBrains Mono) over the network. If you're offline, the fonts will gracefully fall back to your system's sans-serif/monospace fonts and the app will still work normally.

### Project structure

```
mindforge-ai/
├── index.html   # Page structure and content sections
├── style.css    # Design tokens, themes, layout, animations
└── script.js    # Idea engine, rendering, vault, and all interactivity
```

---

## How the idea engine works

`script.js` contains a `CATEGORIES` object where each category defines:

- `keywords` — substring matches used to detect the category from the idea text
- `requirements` — hardware / software / skills / materials / knowledge lists
- `beneficiaries` — who the idea could help
- `challenges` — problem/solution pairs
- `roadmapActions` — category-specific guidance for each of the 7 roadmap steps
- `overview` / `interesting` / `problem` / `solution` — template functions that weave the user's own idea text into the generated copy

`analyzeIdea()` scores the idea against every category's keyword list and picks the best match (or `general` if nothing matches). `generateBlueprint()` then builds the full blueprint object, using a **seeded pseudo-random generator** (a simple string hash of the idea text) so that scores, selected beneficiaries/challenges, and phrasing stay consistent for a given idea rather than changing on every render.

### Adding a new category

To add a category, add a new entry to `CATEGORIES` in `script.js` with the same shape as the existing ones (see `robotics` or `tech` for a template), then add a matching starter chip in `index.html` if you'd like it surfaced on the homepage. No other code changes are required — rendering, scoring, and the roadmap all read from the category data automatically.

---

## Browser support

Built with modern, widely-supported browser features: `IntersectionObserver`, the Canvas API (for the ambient ember background), `localStorage`, the Clipboard API, and (optionally) the Web Share API. It's tested in current versions of Chrome, Edge, Firefox, and Safari. Older browsers will still load the core experience but may lose some visual flourishes.

---

## License

This is not free to use. This is only authorized for the original developer to use this.
