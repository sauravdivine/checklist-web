# Study notes

How each feature of this app works, and why it is built that way. Written to be read later, for example before an interview.

- Short list of every choice: [DECISIONS.md](DECISIONS.md). The D-numbers below point there.
- What is done and who wrote what: [PLAN.md](PLAN.md), "Status".
- What waits on the backend: [BACKLOG.md](BACKLOG.md).

**Contents**

1. [The big picture](#1-the-big-picture)
2. [Sign in and tokens](#2-sign-in-and-tokens)
3. [Protected routes](#3-protected-routes)
4. [Lists and items with TanStack Query](#4-lists-and-items-with-tanstack-query)
5. [The optimistic tick](#5-the-optimistic-tick)
6. [Page layout](#6-page-layout)
7. [Light, dark and frosted glass](#7-light-dark-and-frosted-glass)
8. [Search](#8-search)
9. [Rename and delete](#9-rename-and-delete)
10. [Tests and CI](#10-tests-and-ci)
11. [Bugs worth talking about](#11-bugs-worth-talking-about)

---

## 1. The big picture

Every piece of data has one home. That is the main idea of the app.

| Data | Where it lives | Why there |
| --- | --- | --- |
| Lists and items | TanStack Query cache | The server owns them, the browser only keeps a copy |
| Who is signed in | React Context (`AuthProvider`) | Many components need it, and it rarely changes |
| Access token | A variable in `src/lib/api.ts` | Never in `localStorage`, where any script on the page could read it |
| Open list, search text | The URL | Survives a refresh, works with Back and bookmarks |
| Theme and style | A class on `<html>`, saved in `localStorage` | CSS needs it before React starts |
| Open dialogs, form text | `useState` | Only one component cares |

**Why no Redux or Zustand?** Most "global state" in an app like this is server data. Once TanStack Query holds that, little is left, and a store would be a second copy to keep in sync (D2).

**shadcn/ui** copies its components into `src/components/ui`. They are our code, so we can restyle them. Radix underneath handles keyboard use and focus.

**Tailwind v4** has no `tailwind.config.js`. The theme is in `src/index.css`: `@theme inline` connects class names to CSS variables, so `bg-primary` uses `--primary`. Dark mode only changes the variables.

---

## 2. Sign in and tokens

Files: `src/lib/api.ts`, `src/features/auth/AuthProvider.tsx`

| | Access token | Refresh token |
| --- | --- | --- |
| Lives | 15 minutes | 7 days from login |
| Stored | In memory | httpOnly cookie, JavaScript cannot read it |
| Used for | Every API request, as a `Bearer` header | Only for getting a new access token |

**When the app starts:** the memory is empty, so `AuthProvider` calls `/auth/refresh` with the cookie, then `/auth/me`. That is why a page refresh keeps you signed in.

**When a token expires:** a request gets a 401, `api()` refreshes once and sends the request again. The component never notices.

**Only one refresh at a time (D16).** Each refresh cookie works once. If two requests use the same one, the backend thinks it was stolen and ends the session. So all callers wait for one shared promise:

```ts
refreshing ??= navigator.locks.request("auth-refresh", requestNewToken).finally(() => { refreshing = null })
return refreshing
```

`??=` starts a refresh only when none is running. The shared promise covers one tab. `navigator.locks` covers several tabs, because they share the cookie (D26).

**Log out** waits for the server. If that request fails, the cookie still works, so showing "signed out" would be wrong. After it succeeds, the access token is dropped from memory, because the server still accepts it until it expires.

**Questions**
- *Why does the status need "loading"?* Before the first refresh answers, we do not know who you are. Without it, a signed-in user would see the sign in page for a moment.
- *Why is auth one state object and not three?* `user`, `status` and `justLoggedOut` change together, so "signed in without a user" can never happen (D28).

---

## 3. Protected routes

Files: `src/routes/ProtectedRoute.tsx`, `src/routes/GuestRoute.tsx`

- `ProtectedRoute`: signed out → go to sign in.
- `GuestRoute`: signed in → go to home. This also does the redirect after a login, so the forms never navigate (D29).

**Questions**
- *Is a protected route a security feature?* No. Anyone can change code in their own browser. The backend checks the token on every request, and that is the protection. The route only decides what to show.
- *Why `replace` on the redirect?* Otherwise Back returns to the protected page, which redirects again, and the user is stuck.

---

## 4. Lists and items with TanStack Query

File: `src/features/lists/queries.ts`

**Query** = read data. **Mutation** = change data. A query is saved under a **key**:

| Key | Holds |
| --- | --- |
| `["lists"]` | All lists, for home |
| `["lists", listId]` | One list with its items |

**Invalidate** means "this data is old, fetch it again if it is on the screen". Keys match from the start, so invalidating `["lists"]` also covers `["lists", listId]`. That is why adding an item updates both the open list and the counts on home with one line:

```ts
onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lists"] })
```

**Two details**
- The cache sits inside `ProtectedRoute`, so logging out removes it. The next user never sees the last user's lists (D38).
- Failed requests are tried again twice, but never after a 4xx: a 404 will be a 404 again.

**The colour of a list is computed, not stored.** It comes from the position, counted from the oldest list, so a new list does not recolour the others (D36).

---

## 5. The optimistic tick

`useToggleItem` in `queries.ts`. The tick shows at once, before the server answers.

| Step | What | Why |
| --- | --- | --- |
| `onMutate` | Stop running refreshes, then change the cache | An older answer could arrive and undo the tick |
| `onError` | Undo **only that item** | Restoring a full copy would also remove other ticks in progress |
| `onSettled` | Refresh, but only after the **last** tick | Refreshing in between makes the other ticks flicker |

`isMutating({ mutationKey }) === 1` means "I am the last one still running".

**Why is a tick optimistic, but not a rename?** A tick is fast, frequent, almost never fails, and is easy to undo. A rename has a dialog that can show "Saving..." and an error, so waiting is fine.

---

## 6. Page layout

File: `src/routes/AppLayout.tsx`

`AppLayout` is the frame: side menu, top bar, assistant. React Router puts the page in its `<Outlet>`. The frame stays when the page changes, so it also holds the state of the assistant.

- **Home** (`/`): three newest lists as cards, then all lists as rows. From 1536 px also the Today panel.
- **List** (`/lists/:id`): one list, with the Assistant, Activity and People tabs beside it.
- **Phone:** one column, and the menu opens as a drawer.

The first design showed every list as a card above the open list. That did not scale to many lists, so each list got its own page (D42).

**Placeholders** (bell, filters, sort, Inbox) say "coming soon". Invented data is only in `sample-data.ts`, and the Today panel is marked "Sample data" (D46).

---

## 7. Light, dark and frosted glass

Files: `index.html`, `src/hooks/useTheme.ts`, end of `src/index.css`

A small script in `index.html` sets the `dark` and `glass` classes **before** the page is drawn. If React did it, dark mode users would see a white flash first (D41).

`useTheme` reads those classes when it starts, then switches and saves them **in the click handler**. An effect is for syncing after a render. Here the click is the reason for the change, so that is where the code belongs.

---

## 8. Search

Files: `filter-lists.ts`, `useListSearch.ts` (both in `src/features/lists`), `src/components/SearchBox.tsx`

```
type "milk" → the URL becomes /?q=milk → ListsOverview reads q → filterLists() → fewer rows
```

- **The text is in the URL.** The search box and the rows are in different parts of the page, and the URL connects them without props or context. It also survives a refresh and the Back button (D53).
- **The filtered list is calculated, not stored.** It follows from two things we already have, the lists and the text. A copy in `useState` would need an effect to stay in sync, and would be one render late. It is like `computed()` in Angular.
- **`replace: true`** while typing. Without it, every letter adds a history entry, and Back goes "milk" → "mil" → "mi".
- **`filter` is safe, `sort` is not.** `filter` makes a new array. `sort` changes the array itself, which here is the one in the cache.
- **Colours use the full list.** With the filtered list, positions change, so lists would change colour while typing.
- **Only titles are searched.** `GET /lists` returns counts, not item names. Searching items needs a backend endpoint (BACKLOG B18).
- **`useTransitions={false}`** on the router (D54). By default the URL state can update a moment late, which can make the cursor jump in a text box that gets its value from the URL.

---

## 9. Rename and delete

Files: `queries.ts`, `RenameDialog.tsx`, `DeleteDialog.tsx`, `ItemRow.tsx` (all in `src/features/lists`), `src/routes/ListPage.tsx`

**The icons** appear when you hover the header card or an item row (D55).
- They are hidden with `opacity: 0`, not `display: none`, so the Tab key can still reach them.
- Touch screens have no hover, so there they always show.
- Only `opacity`, `translate` and `scale` move. The browser can animate those without calculating the layout again. With "reduce motion" on, they only fade.

**Deleting a list** is the special case (D56). Invalidating `["lists"]` would also fetch the open list, which is gone, so the server answers 404.

```ts
queryClient.setQueryData(["lists"], (old) => old?.filter((list) => list.id !== listId)) // gone from home at once
void queryClient.invalidateQueries({ queryKey: ["lists"], exact: true })               // refresh only the overview
```

Then we go to home with `replace: true`, so Back does not return to the deleted list. Deleting an *item* does not need `exact`: the open list still exists, and should refresh.

**The dialogs**
- They stay open while saving, so an error is always seen.
- After deleting an item, the focus moves to the list title. The button that had it is gone, and a keyboard user would start again from the top.

**Only the owner** sees rename and delete for a list. The API answers 404 to everyone else (D17). Hiding the buttons is for a clear screen. The API is the protection.

---

## 10. Tests and CI

**Tests** run the real `App` and fake only `fetch` (D31). They click and type like a user, so they cover routes, hooks and components together, and survive a rewrite of the inside. Small pure functions like `filterLists` have their own tests.

They cannot see CSS: jsdom has no layout. Hover, blur and focus rings were checked in Chrome.

**CI** (`.github/workflows/ci.yml`) runs lint, build and tests on every pull request, and again on `main` (D50).

**Questions**
- *Why run checks in CI if I run them locally?* CI starts from a clean machine and never forgets. It finds missing files and "works on my computer" problems.
- *Why again on `main`?* Two pull requests can each pass alone and break together.
- *Why `npm ci` and not `npm install`?* It installs exactly what `package-lock.json` says, and fails if that file does not match `package.json`.

---

## 11. Bugs worth talking about

| Problem | Cause | Fix |
| --- | --- | --- |
| Glass style: the assistant opened off the screen on phones | An element with `backdrop-filter` becomes the frame for `position: fixed` elements inside it. `transform` and `filter` do the same | Put the blur on `::before`, which has nothing inside it (D52) |
| Glass style: no keyboard focus ring | The glass edge and the ring both use `box-shadow`, and only one rule wins | Combine both in one rule (D52) |
| "You have been signed out" never showed | Two places redirected after log out, and the wrong one was first | One place decides each redirect (D25) |
| Quick ticks disappeared when one failed | The undo restored a full copy of the list | Undo only the item that failed (D40) |
