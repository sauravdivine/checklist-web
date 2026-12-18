# Backlog: in the design, waiting on the backend

Parts of the Colorful design that `checklist-api` does not support yet.
The app is built first with what the API has today. Each item here gets backend support later, then the UI is finished.

"For now" is what the frontend does until then. When an item is built, move it to "Done" with the date.

## Needs the backend

| # | Feature | Where in the design | What the backend needs | For now | Frontend step |
| --- | --- | --- | --- | --- | --- |
| B1 | Continue with Google | Sign in | Google login (backend 2b) | Button shown, disabled | 2 |
| B2 | Forgot password | Sign in | Password reset by email (the backend lists it as not in scope) | Link left out | 2 |
| B3 | Keep me signed in | Sign in | Choice of session length at login (always 7 days today) | Checkbox left out | 2 |
| B4 | Sign in with a username | Sign in field "Email or username" | A username on User, login by either | Label is "Email" | 2 |
| B5 | Share a list: people with access, roles Owner and Member, remove person | Share tab, remove dialog | Members endpoints: list, add by email, remove (backend 3) | Not built | 5 |
| B6 | "Pending" invite for someone who has not signed up | Share tab | Invites by email, accepted on register (backend 3, not designed yet) | Not built | 5 |
| B7 | Suggested people to share with | Share tab, "Suggested" | People you shared with before | Not built | 5 |
| B8 | "Shared with 3" and avatars on list cards | Home, list cards | Member count and names on `GET /lists` | Both hidden | 4, then 5 |
| B9 | "Done by Priya" on an item | Home, checklist rows | Member names with the list (today only `doneById`) | "Done by you" for your own ticks, otherwise "Done" | 4 |
| B10 | "Assigned to Rahul" on an item | Home, checklist rows | An assignee on Item | Line left out | 4 |
| B11 | "Shared with me" menu item | Left menu | Works from `ownerId`, but stays empty until sharing exists | Not built | 5 |
| B12 | People groups: Family, Trip crew | Left menu, "People" | Groups of people | Not built | 5 |
| B13 | Live updates: ticks appear without a refresh, "Priya ticked ... just now" strip | Home | SSE stream per list (backend 4) | Data refreshes on focus and after your own changes | 6 |
| B14 | Activity tab, Inbox with a count, bell with unread count, "Mark all read" | Right panel, left menu, header | Notifications: list, unread count, mark read (not planned yet) | Not built | 6 |
| B15 | Assistant: chat, confirm before sharing, recent actions, Undo, suggested prompts | Right panel, assistant page | Assistant endpoint (not planned yet) | Not built | 7 |
| B16 | Attach a file and voice input in the assistant | Assistant page composer | Upload and speech support | Not built | 7 |
| B17 | "Session ends soon" toast with "Stay signed in" | Toasts | Session expiry sent to the client, and a way to extend it (7 days absolute today) | Not built, sign in again after 7 days | 6 |
| B18 | Search finds items in every list | Header, "Find a list or item" | A search endpoint | Search list titles in the browser | 4 |

## Frontend only (no backend needed)

| # | Item | Plan |
| --- | --- | --- |
| F1 | Colour of each list card (blue, ink, orange) and each done item (yellow, blue, lavender) | Chosen by position in the list |
| F2 | Delete list dialog says "deleted for Priya and Rahul too" | "This list and its 6 items will be deleted. This cannot be undone." until names exist (B5) |

## Done

Nothing yet.
