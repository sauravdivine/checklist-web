# Why decisions: checklist-web (frontend)

My interview revision sheet for the frontend of the shared checklist app.
The backend is a separate repo, `checklist-api` (NestJS), and has its own sheet.
Each decision is based on the code and on `DECISIONS.md` (D numbers), `PLAN.md` and `NOTES.md`.

Order: most likely to be asked first.

---

### 1. Access token in memory, refresh token in an httpOnly cookie, one refresh at a time
- Chose: the access token lives in a JavaScript variable, and the refresh token is an httpOnly cookie the browser sends to `/auth/*`.
- Why: a token in memory is not in `localStorage`, so a script injected later cannot read it back from storage, and JavaScript can never read the cookie.
- Why one refresh: the backend rotates refresh tokens and treats a reused one as stolen, so two refreshes at once would log the user out.
- How: every caller awaits one shared promise, wrapped in `navigator.locks` so two open tabs also refresh only once (D16, D26).
- Instead of: keeping the token in `localStorage`, or letting each failed request refresh by itself.
- Downside: a page reload loses the token, so every start begins with a call to `/auth/refresh`.
- At larger scale: I would keep this pattern and add a strict Content Security Policy, because XSS can still call the API while the page is open.
- Say it in an interview: "The access token only lives in memory and the refresh token is an httpOnly cookie. Because the backend detects a reused refresh token, I made sure only one refresh runs at a time, even across tabs, with a shared promise and a Web Lock."
- Where: `src/lib/api.ts`, `src/features/auth/AuthProvider.tsx`

### 2. Vite + React single-page app, not Next.js
- Chose: a plain Vite + React + TypeScript app that builds to static files.
- Why: everything is behind sign-in, so there is no page that needs SEO or server rendering.
- Why: the backend is already its own NestJS server, so a second server for the frontend adds cost and moving parts.
- Instead of: Next.js with SSR, which `PLAN.md` lists as "not in scope".
- Downside: the first load is one larger JavaScript file (about 185 kB gzipped) and a blank page until it runs.
- At larger scale: I would split routes with `React.lazy` and only consider SSR for public pages such as a landing page.
- Say it in an interview: "Every screen is behind a login, so server rendering gave me nothing. A static Vite build can sit on cheap static hosting and talk to my separate API."
- Where: `vite.config.ts`, `package.json`, `PLAN.md`

### 3. TanStack Query for server data, no Redux or Zustand
- Chose: TanStack Query for everything that comes from the API, `useState` for local UI state, one React Context for auth (D2).
- Why: once the server data has a cache, the client state left is small and local, and a store would be a second copy of the same data.
- Why TanStack Query and not SWR or RTK Query: mutations with rollback and query keys that can be invalidated together.
- Instead of: Redux or Zustand holding lists and items.
- Downside: cache keys must be designed with care, for example `exact: true` after deleting a list, or the deleted list is fetched again and 404s (D56).
- At larger scale: I would add a query key factory and set `staleTime` for each kind of data.
- Say it in an interview: "Most of my state is really server state, so TanStack Query owns it and I don't need a global store. What's left is small UI state in `useState`."
- Where: `src/lib/QueryProvider.tsx`, `src/features/lists/queries.ts`

### 4. Optimistic tick that undoes only the failed item
- Chose: ticking an item updates the cache at once; on error only that one item goes back; the refetch waits for the last tick in progress (D40).
- Why: restoring a full copy of the list also undid the other quick ticks, and refetching early made them flicker (tested in Chrome).
- Instead of: waiting for the server before showing the tick, or the usual "restore the snapshot" pattern.
- Downside: more code than a plain mutation, and it needs a mutation key to count ticks in progress.
- At larger scale: I would move this into a small shared helper for every optimistic edit.
- Say it in an interview: "The tick shows instantly. If it fails, I undo just that item, not a snapshot of the whole list, so other ticks in flight stay. I only refetch after the last one finishes."
- Where: `src/features/lists/queries.ts`

### 5. Live updates over SSE with `fetch-event-source` and my own reconnect loop
- Chose: one `GET /events` stream per tab, read with `@microsoft/fetch-event-source`, which patches the cache by id (D66).
- Why: the native `EventSource` cannot send an `Authorization` header.
- Why my own loop: the library's built-in retry would resend an expired token, so each reconnect takes a fresh token.
- Why resync on every open: anything missed while disconnected comes back through `invalidateQueries()`.
- Instead of: WebSockets (the backend chose SSE), or polling.
- Downside: one open connection per tab, and events missed while offline are only caught by the refetch.
- Downside: an event for my own tick can arrive late, so the client skips `item.updated` for an item whose tick is still in flight.
- At larger scale: I would share one stream across tabs with a `BroadcastChannel`.
- Say it in an interview: "`EventSource` can't send a Bearer token, so I used fetch-event-source with my own reconnect loop that gets a fresh token. On every reconnect I refetch, so nothing missed is lost."
- Where: `src/lib/live-updates.ts`, `src/features/live/useLiveUpdates.ts`, `src/features/live/apply-event.ts`

### 6. Assistant chat streamed, and never sent twice
- Chose: the chat reads `POST /assistant/chat/stream` and shows step lines and text as they arrive; the final `done.reply` replaces them (D70).
- Why: a turn can take a few seconds of tool calls, and with JSON the user only saw dots.
- Why never resend: the assistant may already have changed lists, so a retry could add items twice; only a 401 before the stream starts is resent.
- Instead of: the JSON route, or a library chat UI.
- Downside: a dropped connection shows "Connection lost" with no Try again, so the user checks the list themselves.
- At larger scale: I would add an idempotency key so a retry is safe, and save chat history on the server (not built: a reload starts a new chat).
- Say it in an interview: "The reply streams so you see what the assistant is doing. I never resend a chat request on my own, because it may already have made changes."
- Where: `src/features/assistant/stream-chat.ts`, `src/features/assistant/useAssistantChat.ts`, `src/features/assistant/AssistantChat.tsx`

### 7. Confirm cards for share and delete, built only from the server's fields
- Chose: the assistant only proposes a share or a delete; the card shows the action from `pendingActions`, and nothing happens until Confirm (D69).
- Why: the card shows the exact email or list name the server will act on, never the model's text, so a wrong or manipulated reply cannot change what is confirmed.
- Instead of: letting the model act directly, or showing the request in the reply text.
- Downside: one extra click, and an action can expire (the card shows that on click, from the 404).
- At larger scale: I would add the same confirm step to any new risky tool, and log confirms for audit.
- Say it in an interview: "Destructive or outward-facing actions need a click from the user. The card is built from the server's data, not from what the model wrote, so a prompt injection can't make it show a different email."
- Where: `src/features/assistant/ConfirmCard.tsx`, `src/features/assistant/useAssistantChat.ts`

### 8. Protected and guest routes, with the way back in router state
- Chose: `ProtectedRoute` sends signed-out users to sign in; `GuestRoute` does every redirect after login, so forms never call `navigate()` (D29).
- Why: one place decides each redirect, which fixed a bug where the "signed out" banner never showed (D25).
- Why router state for the way back: a `?next=` link could send someone to any page (an open redirect) (D59).
- Instead of: a `?next=` parameter, or redirects inside each form.
- Downside: the way back is lost after Register or Google sign-in.
- At larger scale: the same; this is only a UX guard, and the real security check is the API returning 401 or 404.
- Say it in an interview: "Protected routes are not security, they're user experience; the API checks every request. I keep the return page in router state, not the URL, so nobody can craft a link that redirects you elsewhere."
- Where: `src/routes/ProtectedRoute.tsx`, `src/routes/GuestRoute.tsx`

### 9. Error and loading states that tell the cases apart
- Chose: only a 401 at start-up means "signed out"; a network error or 500 shows "Could not reach the server" with Try again (D58).
- Why: sending a user who still has a session to sign in, just because the server blinked, would be wrong.
- Also: queries retry twice but never after a 4xx (D38).
- Also: a 429 from the assistant shows a countdown and puts the message back in the box (D75).
- Instead of: one generic error screen.
- Downside: more states to design and test (most were not in the design files).
- At larger scale: I would send these errors to Sentry (planned).
- Say it in an interview: "I separate 'you have no session' from 'the server is unreachable'. A 4xx is never retried, because it would give the same answer."
- Where: `src/features/auth/AuthProvider.tsx`, `src/features/auth/ServerDown.tsx`, `src/lib/QueryProvider.tsx`

### 10. Tailwind CSS v4 + shadcn/ui, colours through theme tokens
- Chose: Tailwind v4 (no config file, `@theme inline`) with shadcn/ui components copied into the repo, Radix underneath (D5).
- Why: shadcn code is mine to restyle to the design, and Radix gives focus traps and keyboard support in dialogs, menus and tabs.
- Why tokens: components use names like `bg-primary` or `bg-tile-mint`, never hex, so light, dark and glass come from one CSS file.
- Why shadcn over a full library such as MUI: it is easier to match a custom design exactly.
- Instead of: MUI or Chakra, or hand-written CSS.
- Downside: I maintain the copied components myself, and there are no automatic upgrades.
- At larger scale: I would move the tokens and components into a shared design-system package.
- Say it in an interview: "shadcn gives me Radix accessibility with code I own, so I could match the design exactly. All colours are tokens, so dark mode is just a different set of variables."
- Where: `src/index.css`, `src/components/ui/`, `components.json`

### 11. Theme set before the first paint
- Chose: a small script in `index.html` puts the `dark` (and `glass`) class on `<html>` before React loads; `useTheme` switches it in the click handler (D41).
- Why: no white flash on a dark-mode load, and it works on the sign-in page too.
- Why `localStorage` here: a theme choice is not secret, unlike tokens.
- Instead of: `next-themes` (removed, D11), or setting the class in a `useEffect`.
- Downside: the theme logic lives in two places, the inline script and the hook.
- At larger scale: I would save the choice on the user's account so it follows them across devices.
- Say it in an interview: "The theme is applied by a tiny inline script before the app renders, so there's no flash. A saved choice wins over the system setting."
- Where: `index.html`, `src/hooks/useTheme.ts`

### 12. The URL holds the state that should survive a reload
- Chose: the open list is `/lists/:id`, search is `?q=`, filters are `?show=` (D35, D53).
- Why: a reload, a bookmark and the Back button all keep what the user was looking at.
- Instead of: `useState` for the search text and the selected list.
- Downside: typing in search must use `replace` so the history does not fill with every letter.
- At larger scale: search would move to the server, because today it only filters titles already loaded in the browser.
- Say it in an interview: "If it should survive a reload or be shareable, it goes in the URL. Search is in `?q=`, and I use `replace` so typing doesn't flood the history."
- Where: `src/features/lists/useListSearch.ts`, `src/features/lists/useListFilter.ts`

### 13. Invite link token kept in `sessionStorage`, then removed from the URL
- Chose: `/invite/:token` saves the token in `sessionStorage` and moves to `/invite` with `replace` (D63).
- Why: the token must survive Register and Google sign-in, where router state is lost.
- Why: it must not stay in the address bar or the history.
- Instead of: keeping the token in the URL or in `localStorage`.
- Downside: opening the link in one tab and signing in from another tab loses it.
- At larger scale: the same; the token alone grants nothing, the backend still checks it against the signed-in email.
- Say it in an interview: "I take the invite token out of the URL right away and keep it in `sessionStorage`, which is per tab, so it survives a sign-up or a Google round trip but doesn't linger in history."
- Where: `src/routes/InviteLinkRedirect.tsx`, `src/features/share/pending-invite.ts`

### 14. Tests through the real app, and CI on every pull request
- Chose: Vitest, jsdom, React Testing Library and user-event; only `fetch` is faked, and flows run through the real `App` (D31).
- Why: one test covers the provider, routes and forms together, the way a user meets them.
- Why Vitest: it uses the same Vite config, so no second build setup.
- Chose: GitHub Actions runs lint, build (which checks types) and tests on every PR and again on `main` after a merge (D50).
- Why the run on `main`: two PRs can each pass alone and break together.
- Instead of: Jest, mocking each hook, or no CI.
- Downside: jsdom has no `matchMedia`, `IntersectionObserver` or `navigator.locks`, so layout and two-tab behaviour were checked in Chrome by hand.
- At larger scale: I would add Playwright end-to-end tests against a real backend, and a deploy step.
- Say it in an interview: "I test like a user: render the real app, fake only the network, click through. CI runs lint, types and tests on every PR and again on main."
- Where: `src/test/mock-fetch.ts`, `.github/workflows/ci.yml`

### 15. A separate frontend repo, no monorepo or Nx
- Chose: `checklist-web` and `checklist-api` are two repos with their own CI.
- Why: a monorepo tool like Nx is extra setup and concepts I did not need for two small apps.
- Instead of: one Nx or Turborepo monorepo with shared types.
- Downside: API types are written by hand on each side (`src/features/*/types.ts`) and can drift.
- At larger scale: I would generate types from an OpenAPI spec, or move to a monorepo with shared packages.
- Say it in an interview: "I kept frontend and backend in separate repos to avoid monorepo tooling. The cost is that types are duplicated, which I'd fix with OpenAPI codegen."
- Where: `PLAN.md`, `src/features/lists/types.ts`

---

## Planned, not built yet

Frontend side only. Backend plans (EC2, Postgres, token usage table, CloudWatch) belong to the `checklist-api` sheet.

- **Static hosting on S3 + CloudFront:** nothing for deployment is in the repo yet.
  - Domain: `checklist.sauravsingh.dev`, with the API on `checklist-api.sauravsingh.dev`. Both are under one parent domain, so the `SameSite=Lax` refresh cookie still works.
  - Needs: `VITE_API_URL` set at build time.
  - Needs: CloudFront to answer every unknown path with `index.html`, so links like `/lists/:id` work.
- **Usage meter with a cap in the assistant:** a UI on top of the planned per-user token and cost table in the backend.
- **Sentry in the frontend**, for errors in the browser.
- Not planned yet but recorded in `BACKLOG.md`: the Activity tab and notifications (no backend yet), search inside items, saved chat history.

## Top 5 follow-up questions

1. **"If the token is in memory, is XSS still a problem?"**
   Yes. An injected script can't steal the token from storage or read the httpOnly cookie, but it can still call the API while the page is open. So memory storage limits the damage, and the real defence is not having XSS: React escapes output, I don't use `dangerouslySetInnerHTML` for model text, and a CSP would be next.

2. **"What happens when two tabs need a refresh at the same time?"**
   Inside one tab, every caller awaits the same promise. Across tabs, the refresh runs inside `navigator.locks.request("auth-refresh")`, so the second tab waits and then uses the new token. Without this, the backend's reuse detection would see the same refresh token twice and end the session.

3. **"How do you make sure the client doesn't miss live events?"**
   SSE doesn't replay missed events here. So on every (re)connect I first open the stream, then invalidate the queries, and anything changed while offline comes back from the refetch. Events are applied by id, so getting one twice is harmless.

4. **"Why not just retry the assistant request when the connection drops?"**
   The assistant may already have created a list or added items before the connection dropped, so a retry could do it twice. I show "Connection lost" and let the user look at their lists. To make retries safe I would need an idempotency key on the server.

5. **"How would you deploy this SPA so deep links work?"**
   Build with `VITE_API_URL` set, upload `dist` to a private S3 bucket behind CloudFront, and set CloudFront to return `index.html` with status 200 for 403 and 404. Hashed asset files get a long cache, and `index.html` gets no cache so a new deploy shows at once.
