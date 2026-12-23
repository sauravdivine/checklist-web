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
| B7 | Suggested people to share with | Share tab, "Suggested" | People you shared with before | Not built | 5 |
| B8 | "Shared by Rahul" on home rows, avatars on home cards | Home cards and rows | The owner's name and the member names in `GET /lists` (today only `memberCount`) | Rows say "You and N" or "Shared with you", cards have no avatars. The list header has them (5a) | 5 |
| B10 | "Assigned to Rahul" on an item | Home, checklist rows | An assignee on Item | Line left out | 4 |
| B12 | People groups: Family, Trip crew (no longer in the new design) | Old left menu, "People" | Groups of people | Not built | 5 |
| B14 | Activity tab, bell with unread notifications (not only invites), "Mark all read" | Right panel, left menu, header | Notifications: list, unread count, mark read (not planned yet) | Placeholder | 6 |
| B15 | Assistant, the rest: replies word by word with step rows, cards in the chat, confirm before sharing or deleting, recent actions, Undo, request pills during a chat, "Talking about <list>" | Right panel, drawer, assistant page | Streaming (backend 7c), share and delete tools with a confirm step, the open list sent with the message, a log of actions | Text chat works (D67) | 7 |
| B16 | Attach a file and voice input in the assistant | Assistant page composer | Upload and speech support | Not built | 7 |
| B17 | "Session ends soon" toast with "Stay signed in" | Toasts | Session expiry sent to the client, and a way to extend it (7 days absolute today) | Not built, sign in again after 7 days | 6 |
| B18 | Search finds items in every list | Header, "Find a list or item" | A search endpoint | Search finds lists by title only, in the browser (D53) | 4 |
| B19 | Pinned lists | Home, the three cards | A pin per user and list (for example on ListMember), and a route to set it | The three newest lists, titled "Newest lists" (D45) | 4 |
| B21 | Today panel: "Ticked today", "Shared lists", people you share with | Home, wide screens | Counts for today, and the members of your lists (B5). Activity itself is B14 | Sample data, marked as such, and none on day one (D65). "Left to do" and "Shared lists" are real | 6 |
| B20 | When a list was last changed, and sort "Recently changed" | Home, rows | Update the list's `updatedAt` when its items change (today only a rename does) | "Created today", newest first, the sort button is a placeholder | 4 |

## Frontend only (no backend needed)

| # | Item | Plan |
| --- | --- | --- |
| F1 | Colour of each list card (blue, ink, orange) and each done item (yellow, blue, lavender) | Built. One of eight colours per list, counted from the oldest (D42) |
| F2 | Delete list dialog says "deleted for Priya and Rahul too" | "This list and its 6 items will be deleted. This cannot be undone." until names exist (B5) |

## Done

| # | Feature | Done |
| --- | --- | --- |
| B23 | Assistant text chat in the drawer and the list tab: create lists, add and tick items in plain words | 2026-12-23 (D67) |
| B13 | Live updates: ticks, items, renames, members and invites without a refresh, a toast when someone ticks | 2026-12-22 (D66) |
| B11 | "Shared with me" page, chips All, Mine, Shared | 2026-12-22 (D64) |
| B22 | Inbox of invites: bell and Inbox count, Accept, Decline | 2026-12-22 (D62) |
| B5 | Share a list: people with access, Owner and Member, remove a person | 2026-12-22 (D60) |
| B6 | "Pending" invites, also for people without an account (as a one-time link) | 2026-12-22 (D60) |
| B9 | "Done by Priya" on an item | 2026-12-22 (D60) |
| B1 | Continue with Google, on sign in and register | 2026-12-21 (D57) |
