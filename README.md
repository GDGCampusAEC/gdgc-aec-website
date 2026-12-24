# GDG on Campus AEC Website

Official community website for **Google Developer Groups on Campus — Asansol Engineering College (AEC)**. Built with Next.js (App Router), React, TypeScript, and Tailwind CSS to showcase events, teams, gallery moments, learning resources, open-source contributions, and community initiatives.

## Features

- **Home (`/`)** — Hero, About, Gallery preview, and interactive Team Train section with light/dark theme support and smooth animations.
- **Events (`/events`, `/events/[slug]`)** — Event listings, dynamic event detail pages with Open Graph/Twitter metadata, and calendar export utilities.
- **Teams (`/teams`)** — Core team directory organized by year.
- **Gallery (`/gallery`)** — Community photo gallery with cinematic lightbox view.
- **Courses (`/courses`)** — Curated learning tracks served via API and `courses.json`.
- **Open Orbit Leaderboard (`/leaderboard`)** — Open-source contribution leaderboard powered by GitHub PR syncing and configurable scoring.
- **Recruitment (`/recruitment`, `/recruitment/apply`)** — Recruitment information, application workflow, and admin export support.
- **TLE & Chill Badge Generator (`/tle-and-chill/badge`)** — Interactive participant badge creator with image cropping, preview dialog, and downloadable export.
- **Admin Dashboard (`/admin`)** — Secret-protected portal for managing events, gallery items, courses, team members, recruitment entries, and Open Orbit sync/configuration.
- **Observability** — Integrated with Vercel Analytics and Speed Insights.

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **UI:** [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS v4](https://tailwindcss.com/)
- **Motion & Icons:** [Framer Motion](https://www.framer.com/motion/), [Lucide React](https://lucide.dev/)
- **Media & Export:** [ImageKit](https://imagekit.io/), [html-to-image](https://github.com/bubkoo/html-to-image)
- **Backend & Data:** [Firebase](https://firebase.google.com/) / Firebase Admin SDK (Firestore)
- **Analytics:** `@vercel/analytics`, `@vercel/speed-insights`
- **Linting:** ESLint 9 (`eslint-config-next`)

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/GDGCampusAEC/gdgc-aec-website.git
   cd gdgc-aec-website
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure environment variables:

   ```bash
   cp .env.example .env.local
   ```

   Fill in the values in `.env.local` (see [Environment Variables](#environment-variables) below).

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | For media uploads | ImageKit URL endpoint (`https://ik.imagekit.io/...`). |
| `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` | For media uploads | ImageKit public key used for uploads. |
| `IMAGEKIT_PRIVATE_KEY` | For media uploads | Server-side ImageKit private key for auth signatures. |
| `ADMIN_SECRET` | For admin & protected APIs | Secret used to authorize `/admin` and protected API routes. |
| `FIREBASE_PROJECT_ID` | For backend data | Firebase Admin SDK project ID. |
| `FIREBASE_CLIENT_EMAIL` | For backend data | Firebase Admin SDK service account client email. |
| `FIREBASE_PRIVATE_KEY` | For backend data | Firebase Admin SDK private key (with `\n` escapes). |
| `GITHUB_TOKEN` | Optional | GitHub Personal Access Token used for Open Orbit PR sync & scoring. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Base URL for SEO/Open Graph metadata (defaults to `https://gdgcaec.in`). |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Client Firebase config | API key referenced in `lib/firebase.js`. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Client Firebase config | Auth domain referenced in `lib/firebase.js`. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Client Firebase config | Project ID referenced in `lib/firebase.js`. |

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Build the production application. |
| `npm run start` | Serve the production build locally. |
| `npm run lint` | Run ESLint across the repository. |
| `node --test tests/tleAndChill.test.mjs` | Run unit tests for TLE & Chill badge utilities. |

## Project Structure

```text
├── app/
│   ├── admin/                # Admin dashboard & Open Orbit controls
│   ├── api/                  # REST route handlers (auth, courses, events, gallery, imagekit, open-orbit, recruitment, team)
│   ├── components/           # Shared UI sections, navbar, footer, theme toggle
│   ├── courses/              # Courses page
│   ├── events/               # Events listing & dynamic event detail pages
│   ├── gallery/              # Photo gallery page
│   ├── leaderboard/          # Open Orbit leaderboard page
│   ├── recruitment/          # Recruitment info & application pages
│   ├── teams/                # Team directory page
│   └── tle-and-chill/badge/  # Participant badge generator
├── lib/                      # Firebase, Open Orbit, recruitment, calendar, and badge helpers
├── public/                   # Static images, SVGs, fonts, and event/badge assets
├── tests/                    # Automated tests (TLE & Chill utilities)
├── courses.json              # Static courses data
├── .env.example              # Sample environment configuration
└── next.config.ts            # Next.js configuration (remote image domains)
```

## Contributing

Contributions from community members are welcome!

1. Fork the repository and create a feature branch:

   ```bash
   git checkout -b feat/your-feature
   ```

2. Make your changes and run checks before opening a pull request:

   ```bash
   npm run lint
   npm run build
   ```

3. Commit with a clear message and open a pull request against `main`.

## Community Links

- **Website:** [gdgcaec.in](https://gdgcaec.in)
- **GDG Chapter:** [GDG on Campus Asansol Engineering College](https://gdg.community.dev/gdg-on-campus-asansol-engineering-college-asansol-india/)
- **LinkedIn:** [linkedin.com/company/gdgcampusaec](https://www.linkedin.com/company/gdgcampusaec/)
- **X (Twitter):** [@GDGCampusAEC](https://x.com/GDGCampusAEC)
- **Discord:** [Join the server](https://discord.gg/ChSABNJdY)

## License

This project is licensed under the [MIT License](./LICENSE).
