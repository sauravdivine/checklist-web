# Decisions

A log of choices made while building checklist-web, and choices still open.
Newest first inside each section. "Owner" is the project owner, "Claude" is the AI pair.

## Open: to decide

| # | Question | When it matters | Suggestion |
| --- | --- | --- | --- |
| O1 | Log out dialog copy says "You will need to sign in with Google again", which is wrong for password users. | Step 2 | "You will need to sign in again to see your lists." |
| O2 | The register screen is not in the design. | Step 2 | Same layout as sign in: name, email, password, "Sign in" link. Or Claude adds a design to the canvas first. |
| O3 | Empty, loading and long-text states are not in the design (no lists, loading lists, very long list or person names). | Step 4 | Ask before building each one. |
| O4 | Toasts: the design's toasts are coloured cards (mint, light red, white, yellow) with an icon square and an action button. Sonner's default look is different, and its error icon is `OctagonX` (design: `CircleAlert`). Restyle with `toastOptions.classNames`, or render our own card with `toast.custom()`? | Step 6 (first toast in step 2) | `toast.custom()` with one `AppToast` component, so the markup matches the design exactly. |
| O5 | Shadows: the design uses ink-tinted shadows like `0 20px 60px rgba(45,33,66,0.10)`. Add shadow tokens (`shadow-panel`, `shadow-card`, `shadow-dialog`) or use Tailwind's grey `shadow-xl`? | Step 2 and 3 | Add 3 shadow tokens in `@theme`, with a dark version. |
| O6 | Hover and focus styles are not in the design. | Ongoing | Current choice: hover darkens slightly (`/90`), focus shows the orange ring. Confirm when the owner sees it in the browser. |

## Made

| # | Date | Decision | Why | By |
| --- | --- | --- | --- | --- |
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
