# Plan and progress (frontend)

Goal: the web app for the shared checklist. Sign in (password or Google), lists with tickable items, share a list by email, live updates, notifications, and an AI assistant chat.
The backend is a separate repository, `checklist-api` (NestJS, Postgres, Prisma). Its plan is in that repo. This frontend is built alongside its steps 1 to 4.
No monorepo and no Nx.

## Design (final)

The "Colorful" design, light and dark. The design files are in the `design/` folder of this repo. Read `design/README.md` first, then open the file for the screen you are building. Build to match them: layout, spacing, sizes, radius, copy and the order of elements. They are the source of truth.
The files are also in the Claude Design canvas "Shared checklist UI options" (boards "Colorful" and "Colorful dark").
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
| Ink (text) | `#2d2142` | `#f3eefc` | `--foreground` |
| Panel and card surface | `#ffffff` | `#181226` | `--background`, `--card`, `--popover` |
| Page stage (behind the panel) | `#eceef2` | `#0f0a1a` | `--stage` (custom) |
| Orange (main buttons) | `#ff7a3d` | `#ff7a3d` | `--primary` (text on it stays dark `#2d2142`) |
| Secondary text | `#5f5675` | `#b4abc9` | `--muted-foreground` |
| Soft grey fill | `#f1f4f8` | `#241c36` | `--muted` |
| Lines | `#e6e9f0` | `#2e2545` | `--border`, `--input` |
| Delete red | `#d92d3a` | `#d92d3a` | `--destructive` (white text) |
| Dark ink card (promo, user bubble, toast) | `#2d2142` | `#3b2d5c` | `--ink` (custom), text `--ink-foreground` white |
| Tile yellow | `#ffd166` | `#4a3a12` | `--tile-yellow` |
| Tile blue | `#cfe8ff` | `#16304f` | `--tile-blue` (also `--accent`) |
| Tile lavender | `#eadcf9` | `#32214f` | `--tile-lavender` (also `--secondary`) |
| Tile mint | `#d7f2e3` | `#143a2b` | `--tile-mint` |
| Tile purple | `#cdb4fb` | `#3d2a6b` | `--tile-purple` |
| List card blue | `#2f6bff` | `#2f6bff` | `--brand-blue` |
| Done tick green | `#1f8a5b` | `#1f8a5b` | `--success` |
| Outline button border | `#2d2142` | `#d9cff0` | `--outline-border` (added, see DECISIONS.md D8) |
| Light red (delete icon square, error toast) | `#ffe3e5` | `#4a1620` | `--destructive-soft` (added, see DECISIONS.md D8) |
| Orange as text | `#b93a05` | `#ff9a6c` | `--orange-text` (orange text on white fails contrast, so use this) |
| Red as text | `#d92d3a` | `#ff8a93` | `--destructive-text` |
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
  --background: #181226;
  --foreground: #f3eefc;
  --card: #181226;
  --card-foreground: #f3eefc;
  --popover: #241c36;
  --popover-foreground: #f3eefc;
  --primary: #ff7a3d;
  --primary-foreground: #2d2142;
  --secondary: #32214f;
  --secondary-foreground: #f3eefc;
  --muted: #241c36;
  --muted-foreground: #b4abc9;
  --accent: #16304f;
  --accent-foreground: #f3eefc;
  --destructive: #d92d3a;
  --destructive-foreground: #ffffff;
  --border: #2e2545;
  --input: #2e2545;
  --ring: #ff7a3d;

  --stage: #0f0a1a;
  --ink: #3b2d5c;
  --ink-foreground: #ffffff;
  --tile-yellow: #4a3a12;
  --tile-blue: #16304f;
  --tile-lavender: #32214f;
  --tile-mint: #143a2b;
  --tile-purple: #3d2a6b;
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
- The access token lives in memory only, never `localStorage`.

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

### The backend, as it is now (checked in `checklist-api`)

- `POST /auth/register` with `{ email, password, name }` returns `{ user, accessToken }` and sets the refresh cookie. Password at least 8 and at most 128 characters, name at most 50.
- `POST /auth/login` with `{ email, password }` returns `{ user, accessToken }` and sets the refresh cookie. A wrong email or password is the same 401.
- `POST /auth/refresh` (no body, uses the cookie) returns `{ accessToken }` and sets a new cookie (rotation).
- `POST /auth/logout` returns 204 and clears the cookie.
- `GET /auth/me` with `Authorization: Bearer <accessToken>` returns the current user.
- The refresh cookie is httpOnly, `sameSite: lax`, path `/auth`. The frontend (`localhost:5173`) and backend (`localhost:3000`) are the same site, so the cookie works with `credentials: "include"`.
- Not built yet in the backend: Google login (backend step 2b), forgot password, username login (login is by email), "keep me signed in".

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
- Done when you can register, sign in, refresh the page and stay signed in, and log out and land on sign in again. A wrong password shows an error.

### Step 3. Home layout, in one go

Replace the simple home page with the full layout from `design/Colorful.dc.html`: the stage and white panel, left menu, centre (greeting, list cards, checklist), right panel with the Assistant, Activity and Share tabs, and the light/dark switch. All sample data, nothing from the API yet. Responsive: the three columns stack on a phone.
- Owner: the layout shell, the tabs (shadcn Tabs), the theme hook, the responsive behaviour.
- Claude: the card, avatar stack and progress bar components from the design, the tile colours, review.
- Done when light and dark both match the Colorful boards.

### Step 4. Lists and items from the API

TanStack Query for the lists and items endpoints. Tick an item with an optimistic update, add an item, create a list, switch between lists.
- Owner: the query and mutation hooks and the optimistic tick (the best interview story here).
- Claude: wiring the list cards and rows to the data, empty and loading states (ask the owner first, they are not in the design), tests, review.
- Done when a tick survives a page refresh.

### Step 5. Share (needs backend step 3)

The Share tab: pick a person or type an email, "Pending" for people who have not signed up yet, remove with the confirm dialog.
- Owner: the share hook and the combobox logic.
- Claude: the panel markup, dialogs, review.
- Done when a second account sees the shared list.

### Step 6. Live updates and notifications (needs backend step 4)

`fetchEventSource` per list, a toast when someone ticks, the Activity tab with the unread count.
- Owner: the SSE hook (connect, reconnect, cleanup, the Authorization header).
- Claude: toast and Activity markup, review.
- Done when two browsers stay in sync.

### Step 7. Assistant chat (later, needs an assistant endpoint in the backend, not planned yet)

Chat page, confirm card before sharing, thinking and error states, Undo. Designs: `design/colorful-assistant.dc.html` and `design/colorful-assistant-states.dc.html`.

## Rules

- Use the semantic tokens (`bg-primary`, `text-muted-foreground`, `bg-tile-mint`). No raw hex in components.
- Text on orange stays dark. Orange text on a light background uses `text-orange-text`.
- Keep the Radix behaviour of the shadcn components: focus trap in dialogs, keyboard use in tabs and menus. Every input has a label, every icon-only button has an `aria-label`, keep a visible focus ring.
- Server data goes through TanStack Query only. Local UI state uses `useState`.
- Not in scope: Next.js, SSR, Redux or Zustand, a form library, i18n, Nx.

## Status

Decisions made and still open are logged in [DECISIONS.md](DECISIONS.md).

- [x] Design chosen (Colorful, light and dark) and component library chosen (shadcn/ui)
- [x] Design files copied to `design/`
- [x] Step 1: Setup and theme (built by Claude, checked by the owner 2026-12-18)
- [ ] Step 2: Sign in and log out (next)
- [ ] Step 3: Home layout
- [ ] Step 4: Lists and items
- [ ] Step 5: Share
- [ ] Step 6: Live updates and notifications
- [ ] Step 7: Assistant chat

Who did what (fill in as each step ends):

| Step | Owner wrote | Claude wrote | Interview questions to be ready for |
| --- | --- | --- | --- |
| 1 | Ran `npm create vite`, Tailwind, the alias, `shadcn init`. Chose Nova, local Geist, the radius scale. | Merged `index.css` tokens, restyled Button, added components and packages, env files, folders, lint and editor config, test page, DECISIONS.md. | Why Tailwind v4 has no `tailwind.config.js`, and what `@theme inline` does. Why shadcn copies components into the repo instead of being an npm library. |
