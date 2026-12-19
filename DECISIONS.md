# Decisions

A log of choices made while building checklist-web, and choices still open.
Newest first in "Made". "Owner" is the project owner, "Claude" is the AI pair, "Backend contract" means the rule comes from `checklist-api` (see PLAN.md, "The backend, as it is now").

## Open: to decide

| # | Question | When it matters | Suggestion |
| --- | --- | --- | --- |
| O3 | Very long names of people are not in the design (long list titles are done: two lines on the card, full in the open list). | Step 5 | Ask when sharing is built. |
| O4 | Toasts: the design's toasts are coloured cards (mint, light red, white, yellow) with an icon square and an action button. Sonner's default look is different, and its error icon is `OctagonX` (design: `CircleAlert`). Restyle with `toastOptions.classNames`, or render our own card with `toast.custom()`? | Step 6 (first toast in step 2) | `toast.custom()` with one `AppToast` component, so the markup matches the design exactly. |
| O6 | Hover and focus styles are not in the design. | Ongoing | Current choice: hover darkens slightly (`/90`), focus shows the orange ring. Confirm when the owner sees it in the browser. |
| O11 | If the backend is down when the app starts, the user lands on sign in with no explanation, even with a valid session. | Polish | Show a "Could not reach the server" message with Retry. |
| O18 | After signing in, go back to the page the user first asked for, not always home. | Steps 3 and 4, once lists have URLs | `ProtectedRoute` passes the location in the redirect's `state`. |
| O19 | CI on pull requests (lint, build, tests), planned in D18 for when tests exist. They do now. | After the home page (owner, 2026-12-19) | One GitHub Actions workflow, like the backend's. |
| O20 | The design has no buttons for rename and delete (the API supports both), and search is left out for now. | The PR after the home page | A "⋯" menu on the open list and on each item. Search filters list titles in the browser (B18). |

## Made

| # | Date | Decision | Why | By |
| --- | --- | --- | --- | --- |
| D38 | 2026-12-19 | `QueryProvider` sits inside `ProtectedRoute`, so logging out drops all cached data. Queries retry twice, but never after a 4xx. | Otherwise the next user on the same browser could briefly see the last user's lists. | Claude |
| D37 | 2026-12-19 | Phone: one column, lists first, then menu and panel. From 768 px: menu and lists, panel below. From 1280 px: three columns. | `design/README.md` asks for this order on a phone. | Claude |
| D36 | 2026-12-19 | List colours count from the oldest list, item colours from the first item (was F1). The open card has a shadow in its own colour. New token `rounded-card` (24 px). | A new list does not recolour the others. | Claude |
| D35 | 2026-12-19 | `/` opens the newest list, each list has the URL `/lists/:id`. One short line for no lists or an empty list, grey blocks while loading (was O3). | A reload or a bookmark keeps the list open. | Owner |
| D34 | 2026-12-19 | Account menu on the avatar: light/dark and log out. The round + opens a "New list" dialog. Shared with me, Inbox, People, the bell and search are left out until they work. The + and the avatar sit next to the greeting until search is back. | The design has no place for log out or the theme switch. | Owner |
| D33 | 2026-12-19 | New logo: the icon with wordmark B, the icon in the browser tab. The animated logo shows on start-up after 300 ms (replaces the plain grey stage of D22). | Owner's new files in `design/logo/`. The delay avoids a flash. | Owner |
| D32 | 2026-12-19 | Home page split: the owner writes the query hooks, the optimistic tick and `useTheme`. Claude builds the screens and tests. | The hooks are the best interview material. | Owner |
| D31 | 2026-12-19 | Tests: Vitest, jsdom, React Testing Library and user-event (dev only). `api.ts` has unit tests. The auth flow is tested through the real `App`, and only `fetch` is faked. | Testing through the app covers the provider, routes and forms together, the way a user meets them. jsdom has no `navigator.locks`, so two tabs were only tested in Chrome. | Owner |
| D30 | 2026-12-19 | Form errors come from one function, `authErrorMessage`, used by sign in and register. 400 shows the server's own text. | The status codes do not overlap, so both forms can share it. | Claude |
| D29 | 2026-12-19 | `GuestRoute` sends signed-in users from `/sign-in` and `/register` to home (was O17). It also does the redirect after a login, so the forms never call `navigate()`. | One place decides each redirect, which is what fixed the log out banner too. | Owner |
| D28 | 2026-12-19 | Auth state is one `useState` object (`user`, `status`, `justLoggedOut`), not three. | They always change together, so states like "signed in with no user" never appear. | Claude |
| D27 | 2026-12-18 | `api.ts`, and `AuthProvider`, `ProtectedRoute` and the form submits (2026-12-19), were written by Claude at the owner's request and explained line by line. | The owner asked for it. | Owner |
| D26 | 2026-12-18 | The refresh runs inside `navigator.locks` as well as one shared promise. | The promise covers one tab only. Two open tabs share the cookie, and refreshing together would trigger the backend's reuse detection. | Claude |
| D25 | 2026-12-18 | Log out: only `ProtectedRoute` redirects. The auth state has `justLoggedOut`, and sign in reads it to show "You have been signed out." | The first version also called `navigate()` with a flag. Tested in Chrome: ProtectedRoute redirected first and the banner never showed. | Claude |
| D24 | 2026-12-18 | Tests (Vitest, React Testing Library, mocked `fetch`) are added once `api.ts` and the auth provider are written (was O10). | Nothing to test before that. | Claude |
| D23 | 2026-12-18 | Tokens added: `shadow-panel`, `shadow-dialog` (ink-tinted, was O5) and `--check-border` (`#5f5675` in both themes). | The design keeps that circle border dark in dark mode, unlike `muted-foreground`. | Claude |
| D22 | 2026-12-18 | Sign in and register, where the design has no answer (was O1, O2, O7, O8, O9): neutral log out copy, register uses the sign in layout, red banner for errors, plain grey stage while starting, art panel hidden below 768 px with less padding. | Suggested by Claude, the owner did not object. Easy to change. | Claude |
| D21 | 2026-12-18 | Right panel: the 3 tabs (Assistant, Activity, Share) are built with a "Coming soon" label. | The basic layout is ready before the backend is. | Owner |
| D20 | 2026-12-18 | Build order: sign in and register, then home with "Hello <name>" and log out, then the layout with real lists, create list and add item together (PLAN.md steps 3 and 4). Other features after. | A working app first, and no sample data to throw away. | Owner |
| D19 | 2026-12-18 | Build first with what the API supports today. Every part of the design without backend support is listed in `BACKLOG.md` with what the backend needs and what the UI does for now (was O12 to O16). | Get a working app first, then add backend support for the rest without losing track. | Owner |
| D18 | 2026-12-18 | Work on branches, one pull request per step (or per docs change) into `main` (was O11). CI comes once tests exist. | Same workflow as the backend, and each step is reviewed as one diff. | Owner |
| D17 | 2026-12-18 | Rename, delete (and later share) a list are shown only when `list.ownerId === user.id`. | The API answers 404 to a non-owner, so the button would only ever fail. | Backend contract |
| D16 | 2026-12-18 | `api.ts` rules: one shared in-flight `/auth/refresh` promise for every caller (start-up, StrictMode's double effect, several 401s at once). Retry the request once. If refresh returns 401, clear the token and go to sign in. Drop the access token from memory on logout. | The backend has refresh-token reuse detection: a second refresh with the same cookie deletes the session and logs the user out silently. Access tokens are stateless and stay valid up to 15 min after logout. | Backend contract |
| D15 | 2026-12-18 | Git repo on branch `main`, first commit holds step 1. Remote: the GitHub repo the owner created. | Each step becomes a clean diff to review. | Owner |
| D14 | 2026-12-18 | ESLint rule `react-refresh/only-export-components` is off for `src/components/ui/**` only. | shadcn files export helpers (`buttonVariants`, `badgeVariants`) next to components on purpose. Our own code keeps the rule. | Claude |
| D13 | 2026-12-18 | `vite.config.ts` uses `import.meta.dirname`, not `__dirname`. | Vite 8 warns that `__dirname` will not work in its upcoming native config loader. | Claude |
| D12 | 2026-12-18 | `src/vite-env.d.ts` types `VITE_API_URL`. `.env` is git-ignored, `.env.example` is committed. | `import.meta.env.VITE_API_URL` is a `string`, not `any`. Secrets never go in git. | Claude |
| D11 | 2026-12-18 | Removed `next-themes` (shadcn's `sonner` installs it). `<Toaster theme=...>` now takes the theme as a prop. | PLAN.md has the owner write a `useTheme` hook in step 3. Two theme systems would fight over the `dark` class. | Claude |
| D10 | 2026-12-18 | Router, `QueryClientProvider` and the auth provider are NOT set up yet, only installed. | They belong to steps 2 and 4, which are the owner's parts. | Claude |
| D9 | 2026-12-18 | Button restyled: `default` orange, extra bold, dark text. `outline` 2 px `outline-border`. `destructive` solid red, white text. `link` uses `text-orange-text`. Sizes: `default` 46 px, `lg` 52 px, `sm` 34 px, `xs` 32 px, `icon` 48 px. | Matches the buttons in `colorful-login`, `colorful-states` and `Colorful`. Orange text on white fails contrast, so links use `orange-text`. | Claude |
| D8 | 2026-12-18 | Two new colour tokens: `--outline-border` (light `#2d2142`, dark `#d9cff0`) and `--destructive-soft` (light `#ffe3e5`, dark `#4a1620`). | The only colours in `design/` with no token. Outline buttons use a light lavender border in dark mode, not the text colour. The light red is behind delete icons and the error toast. | Claude |
| D7 | 2026-12-18 | Radius scale fixed to the design: `sm` 10, `md` 12, `lg` 14, `xl` 16, `2xl` 18, `3xl` 22, `4xl` 28, `panel` 32 px. | The Nova preset multiplies `--radius`, which gives sizes the design does not use (`3xl` about 31 px). Named steps keep `rounded-[22px]` out of components. | Owner |
| D6 | 2026-12-18 | Geist comes from `@fontsource-variable/geist` (bundled with the app), not a Google Fonts link. `--font-sans: 'Geist Variable'`. | Installed by the Nova preset. No request to Google, works offline, one variable file covers all weights. | Owner |
| D5 | 2026-12-18 | shadcn init: Radix UI, Nova preset (Lucide and Geist), neutral base, CSS variables. | Radix is what PLAN.md and the design notes assume. Nova already matches our icon set and font. | Owner |
| D4 | 2026-12-18 | No `baseUrl` in the tsconfigs, only `paths`. | TypeScript 6 deprecates `baseUrl`. `paths` resolves relative to the tsconfig file. | Claude |
| D3 | 2026-12-18 | Versions from the templates: Vite 8, TypeScript 6, React 19, Tailwind 4.3, shadcn CLI 4, react-router 8, TanStack Query 5. | Latest at the time of setup. | Owner |
| D2 | 2026-12-17 | No Zustand or Redux. Server data in TanStack Query, selected list in the URL, auth in a React Context, the rest in `useState`. | After TanStack Query takes the server data, the client state left is small and local. A store would be a second copy of the same data. | Owner |
| D1 | 2026-12-17 | Setup (step 1) done by Claude at the owner's request. The owner takes over from the components and services in step 2. | The owner wants to spend his time on the parts he will explain in interviews. | Owner |
