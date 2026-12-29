# Plan and progress (frontend)

Goal: the web app for the shared checklist. Sign in (password or Google), lists with tickable items, share a list by email, live updates, notifications, and an AI assistant chat.
The backend is a separate repository, `checklist-api` (NestJS, Postgres, Prisma). Its plan is in that repo. This frontend is built alongside its steps 1 to 4.
No monorepo and no Nx.

## Design (final)

The "Colorful" design, light and dark. The design files are in the `design/` folder of this repo. Read `design/README.md` first, then open the file for the screen you are building. Build to match them: layout, spacing, sizes, radius, copy and the order of elements. They are the source of truth.
The files are also in the Claude Design canvas "Shared checklist UI options" (boards "Colorful" and "Colorful dark").
The home and list pages were redesigned on 2026-12-20 (canvas boards "Option 3", files `design/home-o3*.dc.html`), because showing every list as a card did not scale to many lists. Home is now an overview of all lists, and each list has its own page. These files replace `Colorful.dc.html` and `dark-app.dc.html`.

The dark theme uses the **Warm graphite** palette (chosen 2026-12-20): brown-tinted greys instead of the first purple-navy. The pastel tiles in dark are see-through tints (`rgba`), so they sit well on any dark surface. The `dark-*` and `*-dark` design files show it.

There is also a **Frosted glass** style (added 2026-12-20), picked in the account menu under Style. It is separate from Light/Dark: the page gets a `glass` class next to `dark`, saved in `localStorage` as `style`, and set before the first paint by the script in `index.html`. All of it is CSS at the end of `src/index.css` (see-through surfaces, blur, grain, glass on the coloured pieces); progress bars stay solid. The page background and the main panel carry the classes `app-stage` and `app-panel` for those rules. Design: `design/glass/`.
Look: one white rounded panel on a grey stage, pastel tiles (yellow, blue, lavender, mint), deep ink-purple cards, orange accent, 14 to 28 px rounded corners, Geist font.
The "Workspace" design is not included and is not built.

## How we work together

This is built step by step, and the owner writes part of it himself. He will talk about this project in interviews, so he must have written and understand the important parts.

- Claude does not build a whole step alone. At the start of each step, Claude gives a short plan with a split: what the owner does, what Claude does, and what is reviewed together. The owner agrees or changes it before any code is written.
- Default split:
  - **Owner:** the logic he should be able to explain: the API client, auth state, TanStack Query hooks, optimistic updates, the SSE hook, form handling. He also runs the setup commands himself.
  - **Claude:** the repetitive parts: markup and styling copied from the design files, config, boilerplate, tests for the owner's code, and explaining anything unclear.
  - **Together:** Claude reviews the owner's code before the step is marked done (bugs, accessibility, naming, what an interviewer would ask about it).
- If the owner asks Claude to write one of his parts, Claude writes it and explains it line by line. Nothing is hidden.
- Each step ends with something visible in the browser, a short "who did what" note in the Status list below, and one or two interview questions about that step that the owner should be able to answer.
- Do not move on to the next step until the current one works and the owner says so.

## Stack

| Part | Choice |
| --- | --- |
| Build | Vite, React, TypeScript |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`, no `tailwind.config.js`) |
| Components | shadcn/ui (Radix underneath), copied into `src/components/ui` |
| Icons | lucide-react |
| Toasts | Sonner (shadcn `sonner`) |
| Routing | react-router |
| Server data | TanStack Query |
| Live updates | `@microsoft/fetch-event-source` (EventSource cannot send an Authorization header) |
| Font | Geist, self-hosted with `@fontsource-variable/geist` (installed by the shadcn Nova preset) |

Not used: Next.js, Redux or Zustand (server state is TanStack Query, UI state is `useState`), a form library, i18n.

## Setup steps

Use npm. If `npm install` fails with a peer dependency error, add a `.npmrc` with `legacy-peer-deps=true`, as in the backend.

### 1. Create the Vite project

```bash
cd ~/Documents/vibe-code
npm create vite@latest checklist-web -- --template react-ts
cd checklist-web
npm install
npm run dev        # http://localhost:5173 (the backend allows this origin for CORS)
```

If the folder already holds `PLAN.md` and `CLAUDE.md`, answer "ignore files and continue" when the CLI asks, or create the project in a temporary folder and move the files in.

### 2. Tailwind CSS v4

```bash
npm install tailwindcss @tailwindcss/vite
```

Replace everything in `src/index.css` with:

```css
@import "tailwindcss";
```

In `vite.config.ts`, add `tailwindcss()` to `plugins`. Delete `src/App.css`.

### 3. The `@` import alias

`@types/node` is already in the Vite template (it was `npm install -D @types/node` in older templates).

Add to `compilerOptions` in BOTH `tsconfig.json` and `tsconfig.app.json`:

```json
"paths": { "@/*": ["./src/*"] }
```

No `baseUrl`: TypeScript 6 deprecates it, and `paths` resolves relative to the tsconfig file.

`vite.config.ts` should end up as:

```ts
import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
```

### 4. shadcn/ui

```bash
npx shadcn@latest init
```

Pick Radix UI, the Nova preset (Lucide / Geist), the neutral base colour and CSS variables when asked. It creates `components.json`, `src/lib/utils.ts` and adds the theme variables to `src/index.css`. Check what it wrote before moving on, because the next step replaces the colours.

### 5. Font

Nothing to do. The Nova preset installs `@fontsource-variable/geist` and imports it in `src/index.css`, so the font is bundled with the app (no request to Google Fonts, one variable file covers weights 100 to 900). Decided 2026-12-18 instead of the Google Fonts link.

The font is set in the `@theme inline` block below (`--font-sans: 'Geist Variable'`, the name the local font registers).

### 6. Colours from the design

shadcn uses semantic names (`background`, `primary`, `muted`...). Map the design's colours onto them, and add the extra design colours as custom tokens. Components then use `bg-primary`, `bg-tile-yellow` and so on, never raw hex.

| Design colour | Light | Dark | Token |
| --- | --- | --- | --- |
| Ink (text) | `#2d2142` | `#f6f0e9` | `--foreground` |
| Panel and card surface | `#ffffff` | `#1a1714` | `--background`, `--card`, `--popover` |
| Page stage (behind the panel) | `#eceef2` | `#0e0c0a` | `--stage` (custom) |
| Orange (main buttons) | `#ff7a3d` | `#ff7a3d` | `--primary` (text on it stays dark `#2d2142`) |
| Secondary text | `#5f5675` | `#b5aa9c` | `--muted-foreground` |
| Soft grey fill | `#f1f4f8` | `#28231f` | `--muted` |
| Lines | `#e6e9f0` | `#342d27` | `--border`, `--input` |
| Delete red | `#d92d3a` | `#d92d3a` | `--destructive` (white text) |
| Dark ink card (promo, user bubble, toast) | `#2d2142` | `#3b342d` | `--ink` (custom), text `--ink-foreground` white |
| Tile yellow | `#ffd166` | `rgba(255, 209, 102, 0.22)` | `--tile-yellow` |
| Tile blue | `#cfe8ff` | `rgba(91, 155, 255, 0.2)` | `--tile-blue` (also `--accent`) |
| Tile lavender | `#eadcf9` | `rgba(180, 140, 255, 0.2)` | `--tile-lavender` (also `--secondary`) |
| Tile mint | `#d7f2e3` | `rgba(60, 207, 142, 0.18)` | `--tile-mint` |
| Tile purple | `#cdb4fb` | `rgba(180, 140, 255, 0.32)` | `--tile-purple` |
| List card blue | `#2f6bff` | `#2f6bff` | `--brand-blue` |
| Done tick green | `#1f8a5b` | `#1f8a5b` | `--success` |
| Outline button border | `#2d2142` | `#f6f0e9` | `--outline-border` (added, see DECISIONS.md D8) |
| Light red (delete icon square, error toast) | `#ffe3e5` | `rgba(255, 90, 103, 0.2)` | `--destructive-soft` (added, see DECISIONS.md D8) |
| Orange as text | `#b93a05` | `#ff9a6c` | `--orange-text` (orange text on white fails contrast, so use this) |
| Red as text | `#d92d3a` | `#ff8a93` | `--destructive-text` |
| Progress bar: empty part | `#dfe3ea` | `#51463d` | `--track` (added 2026-12-20) |
| Empty tick circle | `#5f5675` | `#857869` | `--check-border` |
| Progress bar: filled part | `#2d2142` | `#f0d9c2` | `--track-fill` (added 2026-12-20) |
| Avatars | `#7a4dff #e0508f #1f9d8a #d9822b` | same | `--avatar-1` to `--avatar-4` (white initials) |

Put this in `src/index.css` after `@import "tailwindcss";`. Keep whatever other variables `shadcn init` wrote (`--chart-*`, `--sidebar-*`), and replace the colour values it set for the names below:

```css
:root {
  --radius: 0.875rem;
  --background: #ffffff;
  --foreground: #2d2142;
  --card: #ffffff;
  --card-foreground: #2d2142;
  --popover: #ffffff;
  --popover-foreground: #2d2142;
  --primary: #ff7a3d;
  --primary-foreground: #2d2142;
  --secondary: #eadcf9;
  --secondary-foreground: #2d2142;
  --muted: #f1f4f8;
  --muted-foreground: #5f5675;
  --accent: #cfe8ff;
  --accent-foreground: #2d2142;
  --destructive: #d92d3a;
  --destructive-foreground: #ffffff;
  --border: #e6e9f0;
  --input: #e6e9f0;
  --ring: #ff7a3d;

  --stage: #eceef2;
  --ink: #2d2142;
  --ink-foreground: #ffffff;
  --tile-yellow: #ffd166;
  --tile-blue: #cfe8ff;
  --tile-lavender: #eadcf9;
  --tile-mint: #d7f2e3;
  --tile-purple: #cdb4fb;
  --brand-blue: #2f6bff;
  --success: #1f8a5b;
  --orange-text: #b93a05;
  --destructive-text: #d92d3a;
  --avatar-1: #7a4dff;
  --avatar-2: #e0508f;
  --avatar-3: #1f9d8a;
  --avatar-4: #d9822b;
}

.dark {
  --background: #1a1714;
  --foreground: #f6f0e9;
  --card: #1a1714;
  --card-foreground: #f6f0e9;
  --popover: #28231f;
  --popover-foreground: #f6f0e9;
  --primary: #ff7a3d;
  --primary-foreground: #2d2142;
  --secondary: rgba(180, 140, 255, 0.2);
  --secondary-foreground: #f6f0e9;
  --muted: #28231f;
  --muted-foreground: #b5aa9c;
  --accent: rgba(91, 155, 255, 0.2);
  --accent-foreground: #f6f0e9;
  --destructive: #d92d3a;
  --destructive-foreground: #ffffff;
  --border: #342d27;
  --input: #342d27;
  --ring: #ff7a3d;

  --stage: #0e0c0a;
  --ink: #3b342d;
  --ink-foreground: #ffffff;
  --tile-yellow: rgba(255, 209, 102, 0.22);
  --tile-blue: rgba(91, 155, 255, 0.2);
  --tile-lavender: rgba(180, 140, 255, 0.2);
  --tile-mint: rgba(60, 207, 142, 0.18);
  --tile-purple: rgba(180, 140, 255, 0.32);
  --orange-text: #ff9a6c;
  --destructive-text: #ff8a93;
}

@theme inline {
  --font-sans: 'Geist Variable', system-ui, sans-serif;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-stage: var(--stage);
  --color-ink: var(--ink);
  --color-ink-foreground: var(--ink-foreground);
  --color-tile-yellow: var(--tile-yellow);
  --color-tile-blue: var(--tile-blue);
  --color-tile-lavender: var(--tile-lavender);
  --color-tile-mint: var(--tile-mint);
  --color-tile-purple: var(--tile-purple);
  --color-brand-blue: var(--brand-blue);
  --color-success: var(--success);
  --color-orange-text: var(--orange-text);
  --color-destructive-text: var(--destructive-text);
  --color-avatar-1: var(--avatar-1);
  --color-avatar-2: var(--avatar-2);
  --color-avatar-3: var(--avatar-3);
  --color-avatar-4: var(--avatar-4);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 2px);
  --radius-2xl: 18px;
  --radius-3xl: 22px;
  --radius-4xl: 28px;
  --radius-panel: 32px;
}
```

Check: shadcn's generated `index.css` may already contain an `@theme inline` block and `@layer base` rules. Merge into them. Do not end up with two `@theme inline` blocks. Replace the Nova radius lines (they multiply `--radius`) with the fixed scale above, decided 2026-12-18. Radius classes and the design:

| Class | Size | Used for in the design |
| --- | --- | --- |
| `rounded-sm` | 10 px | small buttons inside inputs, chips |
| `rounded-md` | 12 px | icon tiles, small rows |
| `rounded-lg` | 14 px | inputs, buttons, menu items |
| `rounded-xl` | 16 px | main submit button, 52 px icon squares |
| `rounded-2xl` | 18 px | tiles on the sign in panel |
| `rounded-3xl` | 22 px | cards, toasts |
| `rounded-4xl` | 28 px | dialogs, section panels |
| `rounded-panel` | 32 px | the outer white panel |

Dark mode works by putting the class `dark` on `<html>`. Add a small `useTheme` hook that reads and saves the choice in `localStorage` (inside try/catch) and falls back to `prefers-color-scheme`.

### 7. Components

```bash
npx shadcn@latest add button input label checkbox avatar badge tabs dialog alert-dialog sonner dropdown-menu popover command separator scroll-area textarea
```

shadcn's `sonner` installs `next-themes`. Remove it and pass `theme` to `<Toaster>` as a prop (DECISIONS.md D11). `command` plus `popover` is the combobox for "share with": pick a person or type an email. Render `<Toaster />` once in the app root. Restyle the buttons: primary is orange with dark text, and a second "outline" button has a 2 px ink border (see the design).

### 8. Other packages

```bash
npm install react-router @tanstack/react-query @microsoft/fetch-event-source
```

(`lucide-react` is added by shadcn.)

### 9. API setup

- `.env`: `VITE_API_URL=http://localhost:3000`. Commit `.env.example`, not `.env`.
- One `src/lib/api.ts` fetch wrapper: base URL, JSON, `credentials: "include"` (the refresh token is an httpOnly cookie), `Authorization: Bearer <access token>` from memory, one retry after `/auth/refresh` on 401.
- Only one `/auth/refresh` in flight at a time: every caller awaits the same promise (the backend's reuse detection logs the user out otherwise). If refresh returns 401, clear the token and go to sign in.
- The access token lives in memory only, never `localStorage`. Drop it on logout (it stays valid on the server until it expires).

### 10. Folders

```
src/
  components/ui/     shadcn components (do not hand-edit more than needed)
  components/        shared pieces: AvatarStack, SegmentBar, ListCard, ConfirmCard
  features/
    auth/  lists/  share/  notifications/  assistant/
  lib/               api.ts, utils.ts, theme.ts
  routes/            sign-in, app shell
```

## Build steps

Each step ends with something you can see in the browser and compare to the design file. The order is: set up, sign in and log out with a simple home page, then the full home layout in one go, then features one at a time.

### The backend, as it is now (status from checklist-api, 2026-12-18, checked against its `main`)

Full contract and auth rules: `../checklist-api/docs/frontend-handoff.md`. If it and the backend code disagree, the code wins.

**Done in the backend:** step 1 (lists and items API), step 2a (email and password login: register, login, refresh with rotation and reuse detection, logout, `/auth/me`, a global guard), CI on pull requests.
**Done since:** Google login (backend 2b, 2026-12-21, built in the frontend the same day).
**Done since:** sharing with invites (backend 3, built in the frontend 2026-12-22, steps 5a to 5c).
**Done since:** live updates over SSE, one stream per user (backend 4a, built in the frontend 2026-12-22, step 6a).
**Done since:** the assistant, JSON reply (backend 7b, 2026-12-23, built in the frontend the same day, step 7a). The model is Kimi K3.1 on Bedrock (Claude could not be enabled on the AWS Free plan); the frontend does not depend on the model.
**Done since:** share and delete through the assistant, with a confirm step (`pendingActions`, backend 7b+, built in the frontend 2026-12-25, step 7a+).
**Done since:** the streamed reply (`POST /assistant/chat/stream`, backend 7c, built in the frontend 2026-12-26, step 7b).
**Done since:** the rate limit on the assistant (429 with `Retry-After`, backend 7d, built in the frontend 2026-12-26).
**Not built yet:** no backend plan yet for notifications/Activity. Also not supported: forgot password, username login (login is by email), "keep me signed in".

| Frontend step | Backend support |
| --- | --- |
| 2 Sign in and log out | Ready |
| 3 Home layout | Not needed (sample data) |
| 4 Lists and items | Ready (contract below) |
| 5 Share | Ready (invites, built in 5a to 5c) |
| 6 Live updates, notifications | Live updates ready (`GET /events`), notifications not planned yet |
| 7 Assistant | Ready: 7a and 7a+ (`POST /assistant/chat`, confirm and cancel routes, backend 7b), 7b (`POST /assistant/chat/stream`, backend 7c) |

**Auth routes.** Register, login, refresh and logout need `credentials: "include"`.

| Method | Route | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `{ email, password, name }` | 201 `{ user, accessToken }`, sets cookie | 400 validation, 409 `"Already exists"` |
| POST | `/auth/login` | `{ email, password }` | 200 `{ user, accessToken }`, sets cookie | 401 `"Invalid email or password"` (same for unknown email) |
| POST | `/auth/refresh` | none (cookie) | 200 `{ accessToken }`, new cookie | 401 `"Invalid refresh token"` |
| POST | `/auth/logout` | none (cookie) | 204, cookie cleared | none |
| GET | `/auth/me` | none (Bearer) | 200 `{ id, email, name }` | 401 |

`user` is `{ id, email, name }`. Email: valid, max 254, stored trimmed and lowercased. Password: 8 to 128 characters on register, no other rules. Name: 1 to 50 characters, trimmed.

**Tokens.**
- Access token: JWT, 15 minutes, sent as `Authorization: Bearer`. Stateless: after logout it stays valid until it expires, so the frontend must drop it from memory on logout.
- Refresh token: httpOnly cookie `refresh_token`, `SameSite=Lax`, `Path=/auth` (only sent to `/auth/*`). A new one on every refresh, and each works once. Absolute 7 days from login: refreshing does not extend it.
- `localhost:5173` and `localhost:3000` are the same site, so the cookie is sent in local dev. The dev server must run on exactly `http://localhost:5173`: CORS allows only that origin.

**Rules for `api.ts` and the auth provider (from the backend's design):**
1. On app start: `POST /auth/refresh`. 200: keep the token, then `GET /auth/me`. 401: signed out.
2. On a 401 from a protected route: refresh once, retry the request once. If the refresh itself returns 401, clear the token and go to sign in.
3. **Only ONE refresh at a time.** Reuse detection: if two requests send the same refresh cookie, the second looks like a stolen token and the backend deletes the session, so the user is logged out with no visible reason. All callers that need a refresh await one shared in-flight promise. This also covers React StrictMode running the start-up effect twice in dev.
4. Never put tokens in URLs or logs.

**Lists and items (all need `Authorization: Bearer`).**

| Method | Route | Body | Success |
| --- | --- | --- | --- |
| GET | `/lists` | none | 200 `List[]` newest first, each with `itemCount`, `doneCount` |
| POST | `/lists` | `{ title }` | 201 `List` |
| GET | `/lists/:listId` | none | 200 `List` plus `items: Item[]` oldest first |
| PATCH | `/lists/:listId` | `{ title }` | 200 `List` (owner only) |
| DELETE | `/lists/:listId` | none | 204 (owner only, its items go too) |
| POST | `/lists/:listId/items` | `{ title }` | 201 `Item` |
| PATCH | `/lists/:listId/items/:itemId` | `{ title?, done? }`, at least one | 200 `Item` |
| DELETE | `/lists/:listId/items/:itemId` | none | 204 |

- `List` = `{ id, title, ownerId, createdAt, updatedAt }`, title 1 to 200 characters, trimmed.
- `Item` = `{ id, title, done, doneById, createdAt, updatedAt }`, title 1 to 500 characters, trimmed.
- `done: true` makes the server set `doneById` to the current user, `done: false` clears it. Never send `doneById` or `ownerId`: unknown fields are rejected with 400.
- No separate "get items" route: `GET /lists/:listId` returns them.

**Errors: always `{ statusCode, message, error }`.**
- 400: `message` is an array of strings for validation (`["title should not be empty"]`), or one string (`"Send at least one of: title, done"`, `"Validation failed (uuid is expected)"`).
- 401: `"Missing access token"`, `"Invalid or expired access token"` on protected routes. `"Invalid email or password"` on login, `"Invalid refresh token"` on refresh.
- 404: the list does not exist OR you are not a member (the API never says which). Also when a non-owner renames or deletes a list, so hide those actions unless `list.ownerId === user.id`.
- 409: `"Already exists"` when registering a taken email.

**In the design but not in the backend:** listed in [BACKLOG.md](BACKLOG.md), with what the backend needs and what the UI does for now. Build with what the API has today, do not fake the missing parts.

### Step 1. Setup and theme

Setup steps 1 to 10 above.
- Owner: runs the commands, pastes the colour block into `index.css`, checks the result.
- Claude: explains each command, checks the merged `index.css`, builds the small test page.
- Done when a test page shows the orange button, a pastel tile and the Geist font, and the `dark` class flips them.

### Step 2. Sign in and log out (with a simple home page)

Screens: sign in, register, and a plain home page that shows "Signed in as <name>" and a Log out button. The real layout comes in step 3. Design: `design/colorful-login.dc.html` and the log out dialog in `design/colorful-states.dc.html`.
- Differences from the design, because the backend does not support them yet:
  - Label the first field "Email" (not "Email or username").
  - Show the Google button disabled (it works after backend step 2b).
  - Leave out "Keep me signed in" and "Forgot password?" for now.
- The register screen is not in the design files. Build it with the same layout as sign in, with fields name, email, password, and a "Sign in" link. Claude will add a register design to the canvas first if the owner wants one.
- What gets built: `src/lib/api.ts` (fetch wrapper: base URL, JSON, `credentials: "include"`, Bearer token from memory, one retry after `/auth/refresh` on a 401), an auth provider (the access token in memory, user state, `login`, `register`, `logout`), a protected route that sends signed-out people to sign in, and on app start a call to `/auth/refresh` then `/auth/me` so a page refresh keeps you signed in. Log out opens the confirm dialog from the design, then calls `/auth/logout`.
- Owner: `api.ts`, the auth provider, the protected route, the login and register submit logic with error messages.
- Claude: the sign in and register markup from the design, the log out dialog, tests for the auth provider, review.
- Backend: fully supported (backend step 2a). Follow the "Rules for `api.ts` and the auth provider" above, especially one shared in-flight refresh.
- Done when you can register, sign in, refresh the page and stay signed in, and log out and land on sign in again. A wrong password shows an error.

### Step 3. Home layout, in one go

Replace the simple home page with the full layout from `design/Colorful.dc.html`: the stage and white panel, left menu, centre (greeting, list cards, checklist), right panel with the Assistant, Activity and Share tabs, and the light/dark switch. Built together with step 4, so the lists are real from the start (DECISIONS.md D20). The three right tabs say "Coming soon" (D21). Responsive: the three columns stack on a phone.
- Owner: the layout shell, the tabs (shadcn Tabs), the theme hook, the responsive behaviour.
- Claude: the card, avatar stack and progress bar components from the design, the tile colours, review.
- Done when light and dark both match the Colorful boards.

**Redesigned on 2026-12-20** (`design/home-o3*.dc.html`). Routes: `/` is the overview (three cards, then every list as a row), `/lists/:id` is one list. `AppLayout` holds the side menu, the top bar and the assistant: a drawer on home, a tab of the right panel next to a list. The tabs are now Assistant, Activity and People. ~~From 1536 px home also shows the Today panel (`design/wide-3.dc.html`).~~ Changed 2026-12-23 (D68): no Today panel; from 1280 px home has an always-visible panel with Assistant and Activity, and a list's panel opens on People. Parts without a backend are placeholders: they call `comingSoon()` or use `src/features/panel/sample-activity.ts`.

### Step 4. Lists and items from the API

TanStack Query for the lists and items endpoints. Tick an item with an optimistic update, add an item, create a list, switch between lists.
- Owner: the query and mutation hooks and the optimistic tick (the best interview story here).
- Claude: wiring the list cards and rows to the data, empty and loading states (ask the owner first, they are not in the design), tests, review.
- Backend: ready (see the contract above). Parts of the design the API cannot fill yet are in BACKLOG.md (B8, B9, B10, B18, F1, F2), each with what to show for now.
- Done when a tick survives a page refresh.

### Step 5. Share (needs backend step 3)

The People tab (called Share in the first design): pick a person or type an email, "Pending" for people who have not signed up yet, remove with the confirm dialog.
- Owner: the share hook and the combobox logic.
- Claude: the panel markup, dialogs, review.
- Done when a second account sees the shared list.

### Step 6. Live updates and notifications (needs backend step 4)

`fetchEventSource` per list, a toast when someone ticks, the Activity tab with the unread count.
- Owner: the SSE hook (connect, reconnect, cleanup, the Authorization header).
- Claude: toast and Activity markup, review.
- Done when two browsers stay in sync.

### Step 7. Assistant chat (text only first)

Backend: checklist-api step 7 (`POST /assistant/chat`, an AI model on Amazon Bedrock with tools for lists and items). The numbers differ between the repos: frontend 7a needs backend 7b, frontend 7b needs backend 7c. The chat starts as text only: no app components in the chat, no saved history. Share and delete come in 7a+, with a confirm card.

- **7a. Text chat, JSON reply.** The chat in the home drawer and in the list panel's Assistant tab (they share one `AssistantChat` component): message list, composer (Enter sends, Shift+Enter new line, 2,000 characters), a "thinking" row while waiting, errors with Retry, "New chat" to start over. Keeps `conversationId` from the reply in state; a page reload starts a new chat. Changes the assistant makes show up through the live updates we already have, so the list pages need no extra code.
  - Owner: the `useAssistantChat` hook (send, append, pending and error state, `conversationId`).
  - Claude: `AssistantChat` and its parts from `design/colorful-assistant*.dc.html`, the API call, tests with a fake backend, review.
  - Done when "make a list called Test with milk and eggs" in the drawer creates the list and it appears on home, and "mark eggs as done" ticks it.
- **7a+. Confirm before share and delete.** The reply's `pendingActions` become confirm cards under it, built from the server's fields only; Confirm or Cancel calls `/assistant/actions/:id/confirm` or `/cancel`. Design: the share card of `colorful-assistant-states.dc.html`; the delete card and the states after a click follow it (D69).
- **7b. Streaming.** Read the SSE reply with `fetch-event-source` (POST): text appears word by word, tool chips such as "Adding 2 items…".
- **Later:** app components in the chat (a tickable checklist, list card), saved history.

## Rules

- Use the semantic tokens (`bg-primary`, `text-muted-foreground`, `bg-tile-mint`). No raw hex in components.
- Text on orange stays dark. Orange text on a light background uses `text-orange-text`.
- Keep the Radix behaviour of the shadcn components: focus trap in dialogs, keyboard use in tabs and menus. Every input has a label, every icon-only button has an `aria-label`, keep a visible focus ring.
- Server data goes through TanStack Query only. Local UI state uses `useState`.
- Not in scope: Next.js, SSR, Redux or Zustand, a form library, i18n, Nx.

## Status

Study notes per feature are in [NOTES.md](NOTES.md), interview questions with answers in [INTERVIEW.md](INTERVIEW.md). Decisions made and still open are logged in [DECISIONS.md](DECISIONS.md). Design features waiting on the backend are in [BACKLOG.md](BACKLOG.md).

- [x] Design chosen (Colorful, light and dark) and component library chosen (shadcn/ui)
- [x] Design files copied to `design/`
- [x] Step 1: Setup and theme (built by Claude, checked by the owner 2026-12-18)
- [x] Step 2: Sign in and log out (merged 2026-12-19)
- [x] Steps 3 and 4 together: home layout with real lists (merged 2026-12-20)
- [x] New home and list page design, `design/home-o3*.dc.html`, warm graphite dark theme and frosted glass style (merged 2026-12-20)
- [x] GitHub Actions, `.github/workflows/ci.yml` (merged 2026-12-20, seen green and red)
- [x] Search in list titles (`feat/search`)
- [x] Rename and delete (`feat/rename-delete`)
- [x] Google sign-in (`feat/google-login`)
- [x] Server down screen, back to the page asked for after sign in (`feat/server-down-redirect`)
- [x] Step 5: Share, in three PRs: 5a People tab, 5b inbox, 5c invite link page (`feat/share-invite-link`)
- [x] Filters and Shared with me (`feat/list-filters`)
- [x] Empty screens (`feat/empty-states`)
- [x] Step 6a: Live updates (`feat/live-updates`)
- [x] Home panel: assistant always on screen from 1280 px, Activity with sample rows, lists open on People, no Today panel (`feat/home-panel`)
- [x] Smaller screens: list panel slides in below 1280px, icon-only side menu below 992px, the add box sticks to the bottom (`feat/narrow-layout`)
- [x] Add bar: background only while pinned, as a soft gradient (`fix/add-bar-look`)
- [ ] Step 6b: Activity tab and notifications (no backend yet)
- [ ] Step 7: Assistant chat
  - [x] 7a: text chat, JSON reply (`feat/assistant-chat`)
  - [x] 7a+: confirm cards for share and delete (`feat/assistant-confirm`)
  - [x] 7b: streaming (`feat/assistant-streaming`)
  - [x] Too many messages: the 429 card with a countdown (`feat/assistant-rate-limit`)
  - [x] Polish: long emails on the confirm card, stream bubble checked in dark and on a phone (`fix/assistant-polish`)

Who did what (fill in as each step ends):

| Step | Owner wrote | Claude wrote | Interview questions to be ready for |
| --- | --- | --- | --- |
| 3 and 4 | The query hooks (`queries.ts`), the optimistic tick, `useTheme`, the theme script in `index.html`. Guided by Claude with lessons and reviews. | Home layout, list and item screens, dialogs, loading and error states, tests. | Why does invalidating `["lists"]` also refresh the open list? Why undo one item and not restore a full copy? Why refresh only after the last tick? Why is the theme script in `index.html`? Why change the class in the click handler and not in an effect? |
| Home panel | The new layout: assistant always on screen, Activity on home, People first in a list, no Today panel, a drawer that stays open. | `useMediaQuery`, the home panel, the path-keyed list tab, the non-modal drawer, `ActivityPanel`, tests, notes. | How does the layout know the screen is wide? How does a list open on People without an effect? Why a non-modal drawer? |
| Smaller screens | Asked for the flyout, the icon menu below 992px and a sticky add box. Asked Claude to write it. | `Flyout`, `ListFlyout`, the rail in `SideMenu`, `Logo`, `AccountMenu` and `ThemeSwitch`, the 992px breakpoint, the sticky add bar, tests, notes. | How does an icon-only link keep its name? Why a non-modal flyout, and where does the focus go on close? Why did `sticky` not work on a phone? |
| Rate limit | Agreed the plan, chose the countdown. Asked Claude to write it. | `RateLimited`, taking the message back, the countdown card, tests, notes. | Why does the message go back into the box? Why no Try again? Why hide the ticking number from screen readers? |
| 7b Streaming | Chose to keep the reply running when the drawer closes, chips at the end, no Try again after a lost connection. Asked Claude to write it. | `streamChat`, the live bubble and step lines, the stream fake for tests, tests, notes. | Why must the request never be retried? Why replace the streamed text with `done.reply`? How is a streaming reply kept from being read word by word? |
| 7a+ Confirm cards | Agreed the plan and the open points, asked Claude to write it. | The action state and the confirm mutation in `useAssistantChat`, `ConfirmCard`, `CopyLinkField`, tests, notes. | Why does the assistant only propose? Why build the card from `pendingActions` and not the reply? Why is the card's state in the hook, and why the callbacks on `useMutation`? |
| 7a Assistant chat | Asked Claude to write it, including the hook. | `useAssistantChat`, `AssistantChat`, drawer and tab wiring, Today's "Ask the assistant", tests, notes. | Why is the chat state in the layout? Why does the browser send only the new message? How does home show the new list when the chat never touches the cache? What happens on New chat during a reply? |
| 6a Live updates | Asked Claude to write the SSE hook and explain it. | `runLiveUpdates`, `useLiveUpdates`, `applyEvent`, the in-flight tick guard, toast, leaving a gone list, the fake stream for tests, tests, notes. | Why not `EventSource`? Why your own loop? Why open first, then refetch? How does a late event of your own tick not undo a newer click? |
| Empty screens | Added the empty-state designs, asked Claude to build them. | `EmptyState`, empty home with starters, empty list, All done, not found, People alone, empty inbox, Today day one, tests, notes. | Why focus with a ref and not state? Why `autoFocus` only on an empty list? How does a page open the layout's drawer? |
| Filters | Chose to keep the cards and to follow the new empty-state designs, asked Claude to write the filter function and the URL hook. | Chips, Shared with me page, empty rows, search clear button, tests, notes. | Why `memberCount` for the chip but `ownerId` for the page? Why no `replace` for a chip? Why did typing drop `?show=`? |
| 5c Invite link | Asked Claude to write the token logic and the hooks. | Token storage, redirect, invite page, the way back after sign in, register and Google, tests, notes. | Why `replace`? Why `sessionStorage`? Why is `/invite/:token` outside the guards? Why is a POST a `useQuery`? Why is the token in the key? |
| 5b Inbox | Asked Claude to write the hooks. | Inbox hooks, popover, real counts on the bell and Inbox, tests, notes. | Why one request for two buttons? Why `["invites"]` and not under `["lists"]`? Why `onSettled`? When does a new invite show up? |
| 5a People tab | Agreed the plan and the three-PR split, asked Claude to write the hooks and the form. | Share hooks, invite form, People tab, one-time link, remove and leave dialogs, names on items and rows, tests, notes. | Why is the invites key under `["lists", listId]`? Why `enabled`? Why `exact: true` when leaving? Why can the link not be shown again? |
| Server down and redirect | Agreed the plan, asked Claude to write it. | `unreachable` status and Try again, `ServerDown`, the redirect in both route guards, tests, notes. | Why not send the user to sign in when the server is down? How do you tell 401 from a network error? Why router state and not `?next=`? Why not go back after a logout? |
| Google sign-in | `AuthCallback`, and the browser test with a real Google account. | The button link, `/login` redirect, error message, tests, notes. | Why must the callback page not refresh itself? Why is there no token in the redirect URL? Why does Google sign-in remove an old password? |
| Rename and delete | The look: icons only, shown when hovering the card. Asked Claude to write the code. | The four hooks, icons, transition, dialogs, tests. | Why `exact: true` after deleting a list? Why is a rename not optimistic, but a tick is? Why are the icons hidden with opacity and not `display: none`? |
| Search | `filterLists`, reading the search text from the URL in the overview. Asked Claude to write the typing half. | `SearchBox`, `useListSearch`, results and "No lists match", tests. | Why is the filtered list calculated and not stored in state? Why is the search text in the URL? Why `replace: true`? Why must the colour use the full list? |
| Redesign | The new home and list page design. | Overview, list page, assistant drawer, theme switch, tests. | Why is the colour of a list computed and not stored? Why does the layout hold the drawer state and not the page? |
| 2 | Decisions on the flow and redirects, answered the review questions. Asked Claude to write the code. | Screens, log out dialog, `api.ts`, `AuthProvider`, `ProtectedRoute`, `GuestRoute`, form submits (explained line by line), tests. | Why only one refresh at a time? Why does the status need "loading"? Why does log out wait for the server? Is a protected route a security feature? Why does the form not navigate after login? |
| 1 | Ran `npm create vite`, Tailwind, the alias, `shadcn init`. Chose Nova, local Geist, the radius scale. | Merged `index.css` tokens, restyled Button, added components and packages, env files, folders, lint and editor config, test page, DECISIONS.md. | Why Tailwind v4 has no `tailwind.config.js`, and what `@theme inline` does. Why shadcn copies components into the repo instead of being an npm library. |
