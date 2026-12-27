# Siddharth Tyagi — The Annotation Studio (3D Portfolio)

A dark 3D portfolio styled like a computer vision labeling tool with **live GitHub repository sync**, live demo website detection, and dual **3D Constellation / 2D List** views.

## Features

- **Hero 3D Point Cloud**: Renders `SIDDHARTH TYAGI` as glowing instanced voxels that assemble into a neon-green bounding box labeled `person: 0.99`.
- **Live GitHub Constellation**: Every public non-fork, non-archived repository (excluding topic `hide`) appears as a floating 3D object.
  - Hover draws a bounding box with repo name, language, `DEMO`, and `NEW` badges.
  - Click flies the camera to the node and opens the **Repository Inspector** drawer with description, README summary, topics, stars, last updated date, **Live Demo** link (from `homepage` or auto-detected GitHub Pages), and **View Code** link.
  - Repositories tagged with topic `featured` render larger and sort first.
  - Newly created repos get a `NEW` badge and animate into the scene without redeploying.
- **Live Sync Engine**:
  - Server route `/api/repos` (`src/app/api/repos/route.ts`) calls the official GitHub REST API with server-side `GITHUB_TOKEN`, full pagination, 60-second caching, CORS support, and last-good-snapshot fallback on API errors or rate limits.
  - Client polls every 60 seconds and re-fetches on tab focus.
  - Automatic graceful fallback to the public GitHub REST API when deployed as a static GitHub Pages export without a backend server.
- **Accessibility & Performance**:
  - Responsive, lighter 3D scene on mobile, lazy-loaded Three.js via `next/dynamic`.
  - Respects `prefers-reduced-motion`.
  - Full `2D LIST` view toggle + automatic fallback if WebGL is unavailable.
  - Keyboard accessible (`Escape` closes drawer, Quick Select bar, focus outlines).

## Local Development

```bash
cp .env.example .env.local
# Add GITHUB_TOKEN (optional for local dev, recommended for 5,000 req/hr)
npm install
npm run dev
```

## Deploying to Server Mode (Vercel / Netlify) — Recommended for `GITHUB_TOKEN`

Because `GITHUB_TOKEN` must stay server-side and never be sent to the browser:

1. Deploy this repo to **Vercel** or **Netlify**.
2. Set environment variable `GITHUB_TOKEN` (a fine-grained PAT with public read access, or classic token with no extra scopes).
3. `/api/repos` will serve live, authenticated, 60s-cached GitHub data with full README summaries.

## Deploying to GitHub Pages (`https://sidtyagi001.github.io/`)

GitHub Pages is static-only and cannot execute `/api/repos` with a secret token. You have two options:

1. **Best (recommended)**: Set GitHub Repository Variable `NEXT_PUBLIC_REPOS_API_URL` to your deployed server endpoint (e.g. `https://tyagi-siddharth.netlify.app/api/repos`). The included `.github/workflows/deploy-pages.yml` builds a static export pointing to it!
2. **Zero-backend fallback**: Leave `NEXT_PUBLIC_REPOS_API_URL` blank — the site will fetch directly from `https://api.github.com/users/Sidtyagi001/repos` every 60s with `localStorage` stale-data fallback (limited to 60 req/hr per visitor IP).
