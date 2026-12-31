<div align="center">
  <img src="./public/senkou-circle-logo.png" width="150" alt="Senkou logo" />
  <h1>Senkou</h1>
  <p><strong>A beautifully designed, infinite-scrolling AniList library built with TanStack Start.</strong></p>
  <p><a href="https://docs.anilist.co/guide/introduction">AniList API Guide</a> · <a href="https://tanstack.com/start/latest">TanStack Start</a></p>
  <p>
    <a href="https://tanstack.com/start/latest">
      <img src="./public/tanstack-circle-logo.png" height="56" alt="TanStack Start logo" />
    </a>
    &nbsp;&nbsp;
    <a href="https://react.dev/">
      <img src="https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg" height="56" alt="React logo" />
    </a>
    &nbsp;&nbsp;
    <a href="https://orm.drizzle.team/">
      <img src="https://avatars.githubusercontent.com/u/108468352?s=200&v=4" height="56" alt="Drizzle ORM logo" />
    </a>
    &nbsp;&nbsp;
    <a href="https://tailwindcss.com/">
      <img src="https://upload.wikimedia.org/wikipedia/commons/d/d5/Tailwind_CSS_Logo.svg" height="56" alt="Tailwind CSS logo" />
    </a>
    &nbsp;&nbsp;
    <a href="https://ui.shadcn.com/">
      <img src="https://avatars.githubusercontent.com/u/139895814?s=200&v=4" height="56" alt="shadcn/ui logo" />
    </a>
    &nbsp;&nbsp;
    <a href="https://anilist.co/">
      <img src="https://anilist.co/img/icons/icon.svg" height="56" alt="AniList logo" />
    </a>
  </p>
</div>

## Vision

Senkou (線光) is an IMDB-style experience for anime, manga, and characters. Stage 1 centers on a cinematic, URL-driven browsing surface powered by TanStack Start RSC loaders + React Query hydration, spotlight carousels, and infinite-scroll-ready grids. Later stages layer in auth, watchlists, recommendations, and social features while holding the performance budgets (TTFB < 200 ms cached, LCP < 2.5 s, CLS < 0.05).

## Features

- Filter trending anime by mood. Share a link like `/?mood=unwind` for slice-of-life picks, or select All to reset.

- Switch between featured anime using the spotlight covers or arrows. Press `Cmd/Ctrl+K` to search, open a poster for details, or sign in to save a title to your watchlist.
- Senkou Roulette picks from the first 20 trending matches, skipping music videos and titles labeled as promos or trailers. Set a mood and a maximum runtime per episode or film. Spin again for a different title until you have seen the full set. A link like `/?roulette=mystery&minutes=10` shares the filters, and each visitor draws their own pick.
- Sidebar-first Anime, Manga, and Characters routes that preload AniList data in loaders, hydrate client search from URL params, and reuse cached list data inside detail panels.
- Press Up or Down to highlight suggestions and Enter to open a title. Escape returns to the field. Enter with no highlight searches instead.
- The main search field opens Plus Ultra when empty. Use Filters or Alt+Down while typing. Choose one or more illustrated categories. A name is optional: Show results opens the matching library, most popular first. For example, `/anime?season=FALL&year=2026` lists Fall 2026 anime. Anime years support swiping, arrow keys, and direct selection back to 1940. Suggestions and results use the same filters. The counts describe the results displayed. View all keeps relevant filters. Clear query keeps filters and Clear filters keeps the query. AniList spoiler blocks are masked before display.
- The search field also reads filter words. Type `fall 2026`, `movie 1998` or `2026年秋アニメ` and press Enter to browse. With a title and a year, such as `Naruto 2002`, the filters appear as the first suggestion. Enter still searches the exact text unless you highlight it. The word list is in `src/lib/search-words.ts`.
- Search includes paused and announced titles and leaves out cancelled ones. An unreleased anime says so instead of showing streaming links. Links with invalid filters open the page without them.
- Anime details load AniList streaming links on demand. Senkou opens official title pages externally and never hosts or plays video. Six titles have dated US and India listings checked against JustWatch. Only matching AniList providers are shown for those checks. The checks expire after seven days. For other titles and regions, the app marks the links unconfirmed and offers a regional JustWatch search. Refresh the dated list and its tests in `src/data/queries/watch.ts` only after checking the linked regional guides.
- Where to watch suggests a country from the device time zone when supported, without geolocation or a country lookup service. Your manual selection, including No region, takes priority until you switch back to Auto. Viewing links use local provider logos and show the service name if artwork is unavailable. The icons in `public/providers/` come from [Simple Icons 13.21.0](https://github.com/simple-icons/simple-icons/tree/13.21.0/icons), [Hoopla](https://library.hoopladigital.com/resources/brand-assets/hoopla-digital-logos/) and Wikimedia Commons ([Hulu](https://commons.wikimedia.org/wiki/File:Hulu_logo_%282018%29.svg), [Disney+](https://commons.wikimedia.org/wiki/File:Disney%2B_logo.svg), [HIDIVE](https://commons.wikimedia.org/wiki/File:Hidive_text_logo.svg), [iQIYI](https://commons.wikimedia.org/wiki/File:IQIYI_logo_%282022%29.svg)).
- Roulette prefers regular titles before specials and OVAs. Short pools can still include extras. The app labels them and lets you increase a ten-minute limit to 25 minutes. Reduced motion skips the reel and ticket animation.
- The home decorations use local calendar dates in `src/components/home/season.ts`. Christmas runs December 24–26 and New Year runs December 30 through January 3. New Year adds an indigo sky, illustrated fireworks, a sunrise over Mount Fuji in the expanded sidebar, and warm highlights. Reduced motion keeps the art still. Hide or restore an event using the sparkle or snowflake. Your preference stays in this browser for that event.
- Public navigation reuses the current tab’s session display for up to a minute. Sign-in and profile changes refresh it, logout clears the page, and protected routes still check the session on the server. React Query keeps public feeds for five minutes, searches for two and platform links for fifteen.
- Auth preview: email/password registration + login with bcrypt hashes stored in Postgres, cookie sessions driven by `SESSION_SECRET`, and watchlist add/remove actions.
- Profile polish: system-generated "Joined Since" metadata alongside editable profile fields.
- UX polish: skeleton grids, lazy media, spotlight carousels, retry/backoff messaging on AniList hiccups, a reduced-motion option for the reel, and hotkeys (`Cmd/Ctrl+K`, `Cmd/Ctrl+S`, Shift+?).
- English and Japanese labels cover the shell, Home, search, results, cards and detail windows. Still in English: the headings and carousels on the Anime, Manga and Characters pages, the footer, the shortcuts window, route error pages, sign-in, profile and the spoiler mask. Labels use `i18next` and `react-i18next`. The browser remembers your language choice. Titles and synopses keep the language supplied by AniList.
- The service worker caches static assets and images. AniList queries use the in-memory cache in the current tab and require a connection for new results.
- Theme toggle: Dark/light mode switching with localStorage persistence and Radix color tokens.

## Coming soon

- Staff route with rich detail panels and shared AniList fragments.
- Sticky filter/search bar with quick toggles for format, season, and year.
- Auth.js OAuth (GitHub/Google) plus optional magic links.
- "My Library" watchlist management with filters, pagination, and profile controls.
- Collections, ratings/reviews, activity feed, recommendations, and offline/PWA caching.

## Roadmap

- **Stage 1 — MVP “Beautiful Infinite Scroll” (complete)**
  - [x] RSC loaders fetch AniList GraphQL data for fast first paint; client components hydrate queries and reuse cached data in detail panels and watchlist actions.
  - [x] Sidebar routes for Anime, Characters, Manga, plus a universal Search surface with URL-driven filters and shareable links.
  - [x] Cards ship skeletons, lazy art, empty/error states, and rate-limit-aware retries.
  - [x] Auth + watchlist preview backed by Neon/Drizzle so saved titles show up on the home shelf.
- **Stage 2 — Coming next**
  - [x] Home and library grids load the next page as you scroll. A failed request leaves earlier cards on screen and offers Retry next page.
  - [ ] Sticky filter/search bar with quick toggles for format, season, and year.
  - [ ] Swap to Auth.js OAuth (GitHub/Google) or magic links on top of hardened cookies/sessions.
  - [ ] Server Actions for watchlists with optimistic updates, CSRF protection, and rate-limited mutations.
  - [ ] "My Library" view with filters/pagination plus profile controls (avatar, display name, theme/content rating prefs).
  - [ ] Collections and shareable slugs, ratings/reviews with moderation + helpful votes, activity feed, and recommendations.
  - [ ] Debounced faceted search (year/season/format/studios/tags).
  - [x] PWA support with service worker, offline caching, and installable manifest.
  - [ ] CDN/blobs for cover art and admin tooling for feature flags + moderation queues.
  - [x] i18n with English/Japanese translations, browser detection, and language switcher.

## Stack & structure

- **Framework & data**: TanStack Start (React 19 + Vite). AniList GraphQL is fetched through `src/lib/anilist-client.ts` with backoff for 429/5xx. URLSearchParams are validated (zod) before queries fire.
- **Routing & state**: TanStack Router file routes with loaders for first paint, TanStack Query for hydration/caching, Zustand for sidebar/help state.
- **Styling**: Tailwind CSS v4 + shadcn/ui. Themes and Radix color tokens live in `src/styles.css` and `src/lib/theme`; media uses `@unpic/react` for responsive images.
- **Database**: Neon Postgres + Drizzle ORM for users and watchlists (see `src/db/`), including a user experience level (0-9) and profile bio for future personalization. Server functions manage auth, watchlist mutations, and sessions (`SESSION_SECRET`-backed cookies).
- **Project layout**: Feature folders inside `src/` (`routes`, `components`, `data`, `hooks`, `lib`, `db`). AniList queries and normalizers live in `src/data/queries`; shared UI in `src/components/ui` and `src/components/media/watchlist`.

## Performance & resilience

- AniList requests have a ten-second timeout. Only server errors trigger automatic retries. A rate limit pauses pagination until you retry. A failed search keeps the query and hides the result count.
- Skeletons and lazy images reduce layout shifts; cached list data is reused for detail panels and watchlist writes.
- Keyboard accessibility: Cmd/Ctrl+K (focus search on this page), Cmd/Ctrl+S (toggle sidebar), Shift+? (open help).
- Keep Web Vitals budgets in mind (TTFB < 200 ms cached, LCP < 2.5 s, CLS < 0.05) and avoid leaking secrets.

## Getting started

1. Install dependencies with `pnpm install` (Node 20+).
2. Create a `.env` file with:

   ```
   DATABASE_URL="postgres://user:password@host:port/db"
   SESSION_SECRET="at-least-32-characters"
   # Supabase Storage (profile avatars)
   SUPABASE_S3_ENDPOINT="https://your-project-ref.supabase.co/storage/v1/s3"
   SUPABASE_S3_REGION="us-east-1"
   SUPABASE_S3_ACCESS_KEY_ID="your-access-key-id"
   SUPABASE_S3_SECRET_ACCESS_KEY="your-secret-access-key"
   SUPABASE_STORAGE_BUCKET="avatars"
   SUPABASE_STORAGE_PUBLIC_URL="https://your-project-ref.supabase.co/storage/v1/object/public"
   ```

   Neon is the default Postgres target; `drizzle.config.ts` reads `DATABASE_URL`.
   Create a public bucket in the Supabase dashboard, then find your S3 credentials
   under **Settings → Storage → S3 Access**.

3. (Optional) Sync the schema: `pnpm drizzle:generate && pnpm drizzle:push`.
4. Run the dev server with `pnpm dev` (`http://localhost:3000`). Before shipping, run `pnpm test` and `pnpm build`; preview production output with `pnpm serve`.

Common scripts: `pnpm dev`, `pnpm build`, `pnpm serve`, `pnpm test`, `pnpm drizzle:studio` (inspect data), `pnpm drizzle:generate`, `pnpm drizzle:push`.

## Contributing

Implementation details, development setup, and contributor workflow live in [`CONTRIBUTION.md`](./CONTRIBUTION.md). Check it for environment steps, component/library expectations, data/query patterns, testing gates, and release hygiene.

## Resources

- AniList API & GraphQL guide: https://docs.anilist.co/guide/introduction
- AniList rate limits: https://anilist.gitbook.io/anilist-apiv2-docs/overview/rate-limiting
- TanStack Start: https://tanstack.com/start/latest · Router: https://tanstack.com/router · Query: https://tanstack.com/query
- Tailwind CSS v4: https://tailwindcss.com/docs
- shadcn/ui: https://ui.shadcn.com · Radix Colors: https://www.radix-ui.com/colors/docs
- Drizzle ORM: https://orm.drizzle.team/ · Neon serverless Postgres: https://neon.tech/docs
- Vite: https://vitejs.dev/guide/ · Vitest + Testing Library: https://vitest.dev/ · https://testing-library.com/docs/react-testing-library/intro
