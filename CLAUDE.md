# checklist-web: context for Claude

@PLAN.md

## What this project is

Frontend of a small shared checklist app: sign in (password or Google), lists with tickable items, sharing a list by email, live updates over server-sent events, notifications, and an AI assistant chat.
It is a learning project. The owner is a strong frontend engineer (Angular, TypeScript, React) who wants to be able to explain every part of it in an interview.
The backend is a separate repository, `checklist-api` (NestJS). There is no monorepo and no Nx.

## How to work here

This is built together, step by step, and the owner writes part of it himself so he can explain it in interviews.
- Before writing any code for a step, give a short plan with a split: what the owner does, what you do, what is reviewed together (see "How we work together" in PLAN.md). Wait for his OK or changes.
- Do not write the owner's parts unless he asks. If he does ask, explain the code line by line.
- Review his code before a step is done, and give one or two interview questions about the step.
- At the end of each step, add it to `NOTES.md`: what was built, how it works, and why, in simple words. Every interview question asked in chat goes in `INTERVIEW.md` with its answer. Choices still go in `DECISIONS.md`.
- Do not start the next step until he says the current one is done.

- Explain in simple words. Say what a piece does and why, then show the code.
- Work one step of PLAN.md at a time. Each step ends with something visible in the browser.
- Follow the designs in `design/`. Read `design/README.md`, then open the file for the screen before writing it. Match layout, spacing, radius, copy and element order exactly, with colours through the theme tokens. If the design and the code disagree, or something is missing from the design (empty, loading, long text), say so and ask. Do not invent a new look.
- Keep it minimal. Add a library only when the current step needs it.
- Do not claim something works unless it was run. Say what was and was not tested.

## Conventions

- Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui. Import with the `@/` alias.
- Colours come from the theme tokens in `src/index.css`. No raw hex in components. Text on the orange primary is dark.
- Light and dark theme: the `dark` class on `<html>`.
- Server data uses TanStack Query. Local UI state uses `useState`. No Redux or Zustand.
- API calls go through `src/lib/api.ts` (`credentials: "include"`, Bearer access token held in memory). Never store tokens in `localStorage`.
- Live updates use `@microsoft/fetch-event-source`, not `EventSource`.
- Accessibility: labels on inputs, `aria-label` on icon-only buttons, visible focus, keep the Radix behaviour in dialogs and tabs.
- Not in scope: Next.js, SSR, i18n, a form library.

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run lint
npm test           # Vitest, once. npm run test:watch while working
```

The backend must run on `http://localhost:3000` (see `VITE_API_URL`).
