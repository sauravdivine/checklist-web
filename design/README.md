# Design files (Colorful)

These are the final designs for the checklist app, exported from the Claude Design canvas "Shared checklist UI options".
Build the app to match them. They are the source of truth for layout, spacing, sizes, colours, copy and order of elements.

## Files

| File | Screen | Notes |
| --- | --- | --- |
| `home-o3.dc.html` | **Home (light)** | Side menu with account and Light/Dark switch, search, Assistant button, bell, three cards, then every list as a row with filters and sort. |
| `home-o3-dark.dc.html` | **Home (dark)** | Same layout in dark (Warm graphite). |
| `home-o3-assistant-dark.dc.html`, `home-o3-list-dark.dc.html`, `wide-3-dark.dc.html` | Assistant drawer, list page and wide Today panel in dark | Same layouts as the light files, in Warm graphite. |
| `home-o3-assistant.dc.html` | **Home with the assistant open** | The assistant is a 400 px drawer over the page. The side menu stays visible. |
| `home-o3-list.dc.html` | **List page (light)** | Breadcrumb, coloured header with progress and Share, the items, and a right panel with tabs Assistant, Activity, People. |
| `wide-3.dc.html` | **Not used since 2026-12-23 (DECISIONS.md D68).** Home on a wide screen (light) | Adds the Today panel on the right: three counts, recent activity, people, "Ask the assistant". Page content is at most 1040 px wide. Boards "Wide screen 1" and "2" on the canvas are not used. |
| `Colorful.dc.html` | First app design (light), **replaced** by the `home-o3` files on 2026-12-20 | Keep only for the content of the Activity and Share tabs, which the new files do not show. |
| `colorful-login.dc.html` | Sign in (light) | Email or username plus password, Google button, forgot password, create account link. |
| `colorful-states.dc.html` | Dialogs and toasts (light) | Three confirm dialogs (log out, delete list, remove person), four toasts (success, error, info, warning). |
| `colorful-assistant.dc.html` | Assistant chat page (light) | Full chat: list card result, confirm-before-share card, action lines, typing dots, composer, "Working on" and "Recent actions" side panel. |
| `colorful-assistant-states.dc.html` | Assistant states (light) | Panel-size: new chat, working on it, needs your OK, error. |
| `dark-*.dc.html` | The older five screens in dark (Warm graphite) | Same layout, only colours differ. `dark-app.dc.html` is replaced by `home-o3-dark.dc.html`. |

## How to read a file

- A `.dc.html` file is plain HTML plus a small template syntax. You cannot open it in a normal browser (it needs the design viewer's `support.js`, which is not included). Read it as source.
- Every size, radius, gap, font weight and colour is in the inline `style="..."` attributes. Copy those values exactly (convert to Tailwind classes).
- Template syntax to ignore or translate: `{{ name }}` is a placeholder for data, `<sc-for list="{{ items }}" as="x">` is a loop (a `.map`), `<sc-if value="{{ cond }}">` is a condition, `onClick="{{ fn }}"` is an event handler. The `<script type="text/x-dc">` at the bottom holds the sample data and the small state logic (which tab is open, which items are ticked).
- The names, lists, emails and dates are sample data. Do not hardcode them. They show what real data should look like.
- Ignore `<helmet>` (it only loads the font) and `support.js`.

## Turning the design into code

- Colours: do not copy hex values into components. Map them to the tokens in `PLAN.md` (step 6). The table there lists every design colour with its light and dark token. If a design colour has no token, add one and tell the owner.
- Text on the orange primary button is dark ink (`#2d2142`), never white.
- Components: build with shadcn/ui (Button, Input, Tabs, Dialog, AlertDialog, Sonner, Avatar, Command + Popover for the share box). Restyle them to match the design, do not change the design to match the default shadcn look.
- Icons: inline stroke SVGs, 2 px stroke, round caps. Use the matching lucide-react icon: list = `ListChecks`, users = `Users`, bell = `Bell`, assistant = `Sparkles`, search = `Search`, plus = `Plus`, arrow = `ArrowRight`, tick = `Check`, send = `Send`, close = `X`, share = `UserPlus`, log out = `LogOut`, delete = `Trash2`, remove person = `UserX`, attach = `Paperclip`, voice = `Mic`, undo = `Undo2`, retry = `RefreshCw`, info = `Info`, success = `CircleCheck`, error = `CircleAlert`, warning = `TriangleAlert`.
- Font: Geist, weights 400 to 800.
- The `home-o3` files hold fixed sample HTML, with no template syntax and no working script.
- Responsive: the boards are desktop (1360 px wide). The layout wraps (menu, centre and right panel stack) on narrow screens. On a phone the right panel stacks under the centre, and the menu opens from a button in a top bar (changed 2026-12-20, no board for it). Keep touch targets at least 44 px.
- Accessibility: every input keeps its label, every icon-only button keeps its `aria-label`, selected tabs use `aria-selected`.
- If the design and the code disagree, or something is missing from the design (empty lists, loading, long names), say so and ask. Do not invent a new look.

## Frosted glass style

`glass/glass-light.dc.html` and `glass/glass-dark.dc.html` show the optional Frosted glass style (account menu → Style), in light and dark. `glass/glass-theme.css` was the first sketch; the built version is at the end of `src/index.css`.

## Empty states

| File | Screen |
| --- | --- |
| `empty-home.dc.html` | Home for a new account with no lists: first-list card, New list and Assistant buttons, starter list chips, three how-it-works steps. |
| `empty-shared.dc.html` | Shared with me with nothing shared yet. |
| `empty-list.dc.html` | A list with no items: dashed empty area, the add box focused, the Assistant tab offering to fill it. |
| `empty-states.dc.html` | Smaller cases: search with no results, a filter with nothing in it, Inbox caught up, Today panel on day one, a list with everything ticked, People with only you, Assistant first open, list not found, home with only one list. |

Each has a `-dark` version in Warm graphite.
