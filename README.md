# TinyLib

A cozy isometric library simulation built with TypeScript, Vite, and Phaser 3.

> **Current Milestone — Phase 1 Visual Prototype:**  
> This release is a static visual prototype showcasing the Main Library environment, isometric camera, eight wandering animal visitors with deterministic routines, and an immersive responsive HUD/inspector. Persistent world JSON state, book borrowing history, and GitHub Actions simulation workflows are intentionally deferred to later phases.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite in a desktop or mobile browser. Click or tap any animal in the library to open the inspector card.

## Available Scripts

- `npm install` — install project dependencies.
- `npm run dev` — start the Vite development server.
- `npm test` — run the Vitest unit test suite.
- `npm run build` — run TypeScript type checking (`tsc --noEmit`) and create the production bundle in `dist/`.

## GitHub Pages Deployment

`vite.config.ts` uses `base: './'`, so the contents of `dist/` can be deployed directly to GitHub Pages (at either a repository subpath or custom domain) without any external backend, database, or API keys.

The workflow at `.github/workflows/pages.yml` runs `npm ci`, `npm test`, and `npm run build` on every push to `main` (or via manual `workflow_dispatch`) and deploys `dist/` using GitHub Actions. Set **Settings → Pages → Source** to **GitHub Actions** in your repository to publish it.
