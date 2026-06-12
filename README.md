# SpecBuilder

Internal tool that combines a **White-Label SKU Generator** with a **Spec Sheet Generator**
behind an access portal (login). Built with React + Vite + TypeScript, Supabase (auth, database,
storage) and deployed on Vercel.

## Stack

- **React 19 + Vite + TypeScript**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router** — routing + protected routes
- **TanStack Query** — server state / caching
- **react-hook-form** — forms
- **Supabase** — auth, Postgres, storage
- **Vercel** — hosting

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Supabase credentials
npm run dev
```

### Environment variables

| Variable                 | Where to find it                         |
| ------------------------ | ---------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase → Project Settings → API → URL  |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon |

## Scripts

| Command           | Description              |
| ----------------- | ------------------------ |
| `npm run dev`     | Start the dev server     |
| `npm run build`   | Type-check + prod build  |
| `npm run preview` | Preview the prod build   |
| `npm run lint`    | Run ESLint               |

## Project structure

```
src/
├── lib/
│   ├── skuRules.ts     # SKU segment options, translation maps + buildSku()
│   ├── supabase.ts     # Supabase client
│   └── queryClient.ts  # TanStack Query client
├── hooks/
│   └── useAuth.tsx     # Auth context/provider + useAuth()
├── components/
│   ├── ui.tsx          # Field / Select / TextField primitives
│   ├── Layout.tsx      # App shell + nav
│   └── ProtectedRoute.tsx
├── pages/
│   ├── LoginPage.tsx
│   ├── SkuGeneratorPage.tsx   # Phase 1 — migrated from the HTML generator
│   └── SpecSheetPage.tsx      # Phase 2 — placeholder
├── App.tsx             # Routes
└── main.tsx            # Providers (Query, Router, Auth)
```

## Roadmap

- [x] **Phase 1** — Scaffold, auth portal, SKU Generator (SHORT + LONG SKUs, live preview).
- [ ] **Phase 2** — Spec Sheet builder: auto-description from SKU rules, persist sheets to Supabase, PDF export.
- [ ] **Phase 3** — Saved SKUs library, search, sharing.

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel: **New Project → Import** the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
4. Add the env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Deploy. `vercel.json` already rewrites all routes to `index.html` for client-side routing.
