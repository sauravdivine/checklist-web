# Backlog: in the design, waiting on the backend

Parts of the Colorful design that `checklist-api` does not support yet.
The app is built first with what the API has today. Each item here gets backend support later, then the UI is finished.

"For now" is what the frontend does until then. When an item is built, move it to "Done" with the date.

## Needs the backend

| # | Feature | Where in the design | What the backend needs | For now | Frontend step |
| --- | --- | --- | --- | --- | --- |
| B2 | Forgot password | Sign in | Password reset by email (the backend lists it as not in scope) | Link left out | 2 |
| B3 | Keep me signed in | Sign in | Choice of session length at login (always 7 days today) | Checkbox left out | 2 |
| B4 | Sign in with a username | Sign in field "Email or username" | A username on User, login by either | Label is "Email" | 2 |
| B5 | Share a list: people with access, roles Owner and Member, remove person | People tab (was Share), remove dialog | Members endpoints: list, add by email, remove (backend 3) | Not built | 5 |
| B6 | "Pending" invite for someone who has not signed up | Share tab | Invites by email, accepted on register (backend 3, not designed yet) | Not built | 5 |
| B7 | Suggested people to share with | Share tab, "Suggested" | People you shared with before | Not built | 5 |
| B8 | "Shared with 3", avatars, "You and 3", "Shared by Rahul" | Home cards and rows, list header | Member count and names on `GET /lists` | All hidden | 4, then 5 |
| B9 | "Done by Priya" on an item | Home, checklist rows | Member names with the list (today only `doneById`) | "Done by you" for your own ticks, otherwise "Done" | 4 |
| B10 | "Assigned to Rahul" on an item | Home, checklist rows | An assignee on Item | Line left out | 4 |
| B11 | "Shared with me" menu item, filters All, Mine, Shared | Left menu, home | Works from `ownerId`, but stays empty until sharing exists | Placeholder | 5 |
| B12 | People groups: Family, Trip crew (no longer in the new design) | Old left menu, "People" | Groups of people | Not built | 5 |
| B13 | Live updates: ticks appear without a refresh, "Priya ticked ... just now" strip | Home | SSE stream per list (backend 4) | Data refreshes on focus and after your own changes | 6 |
| B14 | Activity tab, Inbox with a count, bell with unread count, "Mark all read" | Right panel, left menu, header | Notifications: list, unread count, mark read (not planned yet) | Placeholder | 6 |
| B15 | Assistant: chat, confirm before sharing, recent actions, Undo, suggested prompts | Right panel, assistant page | Assistant endpoint (not planned yet) | Not built | 7 |
| B16 | Attach a file and voice input in the assistant | Assistant page composer | Upload and speech support | Not built | 7 |
| B17 | "Session ends soon" toast with "Stay signed in" | Toasts | Session expiry sent to the client, and a way to extend it (7 days absolute today) | Not built, sign in again after 7 days | 6 |
| B18 | Search finds items in every list | Header, "Find a list or item" | A search endpoint | Search finds lists by title only, in the browser (D53) | 4 |
| B19 | Pinned lists | Home, the three cards | A pin per user and list (for example on ListMember), and a route to set it | The three newest lists, titled "Newest lists" (D45) | 4 |
| B21 | Today panel: "Ticked today", "Shared lists", people you share with | Home, wide screens | Counts for today, and the members of your lists (B5). Activity itself is B14 | Sample data, marked as such. "Left to do" is real | 6 |
| B20 | When a list was last changed, and sort "Recently changed" | Home, rows | Update the list's `updatedAt` when its items change (today only a rename does) | "Created today", newest first, the sort button is a placeholder | 4 |

## Frontend only (no backend needed)

| # | Item | Plan |
| --- | --- | --- |
| F1 | Colour of each list card (blue, ink, orange) and each done item (yellow, blue, lavender) | Built. One of eight colours per list, counted from the oldest (D42) |
| F2 | Delete list dialog says "deleted for Priya and Rahul too" | "This list and its 6 items will be deleted. This cannot be undone." until names exist (B5) |

## Done

| # | Feature | Done |
| --- | --- | --- |
| B1 | Continue with Google, on sign in and register | 2026-12-21 (D57) |
