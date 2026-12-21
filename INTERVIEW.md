# Interview questions

The questions from building this app, with short answers. Try to answer first, then click the question. The full explanations are in [NOTES.md](NOTES.md).

## Setup and styling

<details>
<summary><b>1. Why does Tailwind v4 have no <code>tailwind.config.js</code>, and what does <code>@theme inline</code> do?</b></summary>

Version 4 is configured in CSS. `@theme inline` in `src/index.css` connects class names to CSS variables: `--color-primary: var(--primary)` creates `bg-primary`. Dark mode only changes the variables, so the components stay the same.

</details>

<details>
<summary><b>2. Why does shadcn copy components into the repo instead of being an npm library?</b></summary>

The code becomes ours, so we can change the look without fighting a library's styles. Radix, which is a normal package, still handles keyboard use and focus. The cost: we also maintain the copies ourselves.

</details>

<details>
<summary><b>3. Why no Redux or Zustand?</b></summary>

Most shared data here is server data, and TanStack Query holds it. The open list is in the URL, auth is in a Context, the rest is local `useState`. A store would be a second copy of the same data.

</details>

## Auth and tokens

<details>
<summary><b>4. Why is the access token in memory, but the refresh token in an httpOnly cookie?</b></summary>

JavaScript cannot read an httpOnly cookie, so a script injected into the page (XSS) cannot steal the long-lived token. The access token must be readable, because we put it in a header. So it lives only 15 minutes and is never saved to disk.

</details>

<details>
<summary><b>5. Three requests get a 401 at the same moment. What happens?</b></summary>

All three wait for one shared refresh, then each is sent again once. Three separate refreshes would send the same cookie three times. Each cookie works once, so the backend would see theft and end the session.

</details>

<details>
<summary><b>6. What if two browser tabs refresh at the same time?</b></summary>

A shared promise covers one tab only. `navigator.locks` makes the tabs take turns. The second tab then sends the new cookie, because the cookie is shared.

</details>

<details>
<summary><b>7. Why does the auth status need "loading", and not just signed in or signed out?</b></summary>

After a page refresh the memory is empty, and we do not know the answer until the refresh call returns. Without "loading", a signed-in user would be sent to sign in for a moment.

</details>

<details>
<summary><b>8. Why does log out wait for the server?</b></summary>

If the request fails, the cookie still works. Showing "signed out" would be false, and the next person on that computer could get in. A wrong tick is harmless, a false "signed out" is a security problem.

</details>

<details>
<summary><b>9. Is the user fully logged out once the server answers?</b></summary>

Almost. The session is gone, so no new tokens. But the access token is a signed JWT that the backend checks without looking up the session, so it stays valid for up to 15 minutes. That is why we drop it from memory.

It is a trade-off: most requests skip a database lookup, and the short life limits the damage if a token is stolen.

</details>

<details>
<summary><b>10. Why is the Google button a link and not a <code>fetch</code> call?</b></summary>

The browser has to leave the app and show Google's own page. `fetch` only gets data back for our code, and Google's sign-in page cannot be loaded that way.

</details>

<details>
<summary><b>11. Why does the backend never put a token in the redirect URL?</b></summary>

URLs are saved in the browser history, server logs and the `Referer` header sent to other sites. The backend sets the httpOnly cookie instead, and the frontend gets the access token with a normal refresh.

</details>

<details>
<summary><b>12. Why must the <code>/auth/callback</code> page not call <code>refreshSession()</code> itself?</b></summary>

`AuthProvider` already refreshes when the app starts, and the app starts again on that page. Each refresh cookie works once. A second refresh with the same cookie looks like a stolen token, so the backend ends the session and the user is logged out at once. The page only waits for the status and redirects.

</details>

<details>
<summary><b>13. Why does a failed Google sign-in show only "Google sign-in failed"?</b></summary>

The backend gives no reason on purpose. The user cannot fix most causes anyway, and details ("this email belongs to another Google account") would tell an attacker which accounts exist.

</details>

<details>
<summary><b>14. A password account has the same email, and then someone signs in with Google. Why does the backend remove the password?</b></summary>

Pre-account-takeover: an attacker could register your email with a password before you sign up, then wait for you to arrive with Google. If the password still worked, they would be in your account. Google has proved the email belongs to you, so the old password goes.

</details>

## Routes and forms

<details>
<summary><b>15. Is a protected route a security feature?</b></summary>

No. The user controls the browser and can change any code in it. The protection is the backend, which checks the token on every request. The route only decides what to show.

</details>

<details>
<summary><b>16. What goes wrong if the redirect has no <code>replace</code>?</b></summary>

The protected page stays in the history. Back returns to it, it redirects again, and the user is stuck.

</details>

<details>
<summary><b>17. Why does the sign in form not call <code>navigate("/")</code> after login?</b></summary>

`GuestRoute` already sends signed-in users home. The login changes the auth state, and the route reacts. With two places deciding, they can disagree. That really happened with the "You have been signed out" message.

</details>

<details>
<summary><b>18. The button is disabled while sending. Why must the backend still handle duplicates?</b></summary>

The button only stops honest double clicks. Two tabs, a network retry or a script can still send the request twice. For register, a unique constraint on the email makes the second one fail with 409. Checking first is not enough, because two requests can both check before either one saves.

</details>

<details>
<summary><b>19. And creating a list twice?</b></summary>

Titles may repeat, so no constraint stops it. The usual answer is an **idempotency key**: the client sends a unique id with the request, and the server ignores a repeat. This app does not have it.

</details>

## TanStack Query

<details>
<summary><b>20. Why is the list's id part of its query key?</b></summary>

The key is the name of the box the data is stored in. With one name for all lists, opening Goa trip would show Groceries from the cache. `["lists"]` alone also already holds the overview, which has a different shape.

</details>

<details>
<summary><b>21. On a second visit the list shows at once, but there is still a request. Why?</b></summary>

The cached copy is shown first, so there is no waiting. By default it counts as old right away (`staleTime` is 0), so it is also refreshed in the background.

</details>

<details>
<summary><b>22. Why is creating a list a mutation and not a query?</b></summary>

A query reads, and may run again at any time: on focus, on mount, on retry. Creating must happen exactly when the user asks, and once.

</details>

<details>
<summary><b>23. Why does invalidating <code>["lists"]</code> also refresh the open list?</b></summary>

Keys match from the start, and `["lists", listId]` starts with `["lists"]`. So one call refreshes both the open list and the counts on home.

</details>

<details>
<summary><b>24. Why can <code>mutationFn</code> use <code>listId</code> when it is not its parameter?</b></summary>

It is a closure. The function is created inside the hook, where `listId` is a parameter, and it remembers it. The hook gets what is known at render, `mutate()` gets what is known at the click.

</details>

<details>
<summary><b>25. The query cache sits inside <code>ProtectedRoute</code>. What could go wrong if it did not?</b></summary>

The cache would survive a log out. The next user on the same browser could briefly see the last user's lists.

</details>

<details>
<summary><b>26. Why is there no error when you tick while offline?</b></summary>

TanStack Query knows there is no connection, so it pauses the request and sends it later. `onError` only runs when a request was tried and failed.

</details>

## Optimistic updates

<details>
<summary><b>27. When would you use an optimistic update?</b></summary>

When the action is frequent, almost always works, and is easy to undo. A tick fits. Log out does not, because a wrong result is a security problem.

</details>

<details>
<summary><b>28. Why stop running refreshes in <code>onMutate</code>?</b></summary>

A refresh that started before the click still carries the old value. If it arrives later, it overwrites the tick.

</details>

<details>
<summary><b>29. Why build new objects with <code>map</code> and <code>...</code> instead of <code>item.done = true</code>?</b></summary>

React and TanStack Query notice a change by comparing references. Changing the object in place keeps the same reference, so the screen may not update. It is the same idea as OnPush in Angular.

</details>

<details>
<summary><b>30. Why undo one item instead of restoring a copy of the whole list?</b></summary>

The copy was made before other quick ticks. Restoring it removes those too. Setting only the failed item back leaves the others alone.

</details>

<details>
<summary><b>31. Why refresh only after the last tick?</b></summary>

A refresh in between does not know about ticks still on their way, so they would flicker off and on.

</details>

<details>
<summary><b>32. Why did testing only successful ticks hide the undo bug?</b></summary>

The undo code runs only on failure. With two successes it never ran, and the final refresh made everything look right. Test the failure, and a failure mixed with a success.

</details>

<details>
<summary><b>33. After a tick, why does the count on home change later than the tick?</b></summary>

`onMutate` changes only the open list, `["lists", listId]`. The counts are in `["lists"]`, which updates with the refresh at the end.

</details>

<details>
<summary><b>34. Why is a tick optimistic, but a rename not?</b></summary>

A tick has no place to show waiting, so it must feel instant. A rename has a dialog that can show "Saving..." and an error.

</details>

## Theme and layout

<details>
<summary><b>35. Why is the theme script in <code>index.html</code> and not in React?</b></summary>

It runs before the first paint. React starts later, so dark mode users would see a white flash.

</details>

<details>
<summary><b>36. Why change the class in the click handler and not in a <code>useEffect</code>?</b></summary>

The click causes the change, so the code belongs there. An effect is for syncing because something rendered. It would also run on page load, when nothing changed.

</details>

<details>
<summary><b>37. Why does <code>useTheme</code> pass a function to <code>useState</code>?</b></summary>

So the class is read only on the first render, not on every one. The script has already decided, and the hook just asks what it chose.

</details>

<details>
<summary><b>38. Why is the colour of a list computed and not stored?</b></summary>

The backend has no colour field, and the position already gives a stable answer. It counts from the oldest list, so a new list does not recolour the others. The cost: deleting a list can shift the colours of newer ones.

</details>

<details>
<summary><b>39. Why does the layout hold the drawer state, and not the page?</b></summary>

The button that opens it is in the top bar, and the layout holds both the bar and the drawer. State lives in the closest parent of everything that needs it.

</details>

<details>
<summary><b>40. The phone menu and the desktop menu are both in the code, and CSS hides one. Why not check the width in JavaScript?</b></summary>

CSS is right from the first paint and needs no resize listener. `display: none` also hides the menu from the keyboard and screen readers. JavaScript makes sense when the hidden part is heavy to render.

</details>

## Search

<details>
<summary><b>41. Why is the search text in the URL and not in <code>useState</code>?</b></summary>

The search box and the rows are in different parts of the page, and both can read the URL. It also survives a refresh and the Back button.

</details>

<details>
<summary><b>42. If the text is state, should the filtered list be state too?</b></summary>

No. It can be calculated from the lists and the text. A stored copy needs an effect to stay in sync, is one render late, and can be forgotten. It is like `computed()` in Angular.

</details>

<details>
<summary><b>43. Why <code>replace: true</code> while typing?</b></summary>

Without it every letter adds a history entry. After typing "milk", Back would go to "mil", then "mi".

</details>

<details>
<summary><b>44. Why is <code>filter</code> safe here, when <code>sort</code> would be a bug?</b></summary>

`filter` returns a new array. `sort` changes the array itself, which here is the one in the cache, for every component that uses it. Use `toSorted()` or copy first.

</details>

<details>
<summary><b>45. What happens if the colour function gets the filtered list?</b></summary>

The colour depends on the position. Positions change with every letter, so lists would change colour while typing.

</details>

<details>
<summary><b>46. Does an empty search need a special case?</b></summary>

No. `"Milk run".includes("")` is `true`, so every list matches.

</details>

## Rename and delete

<details>
<summary><b>47. Why does deleting a list need <code>exact: true</code>, when deleting an item does not?</b></summary>

After deleting a list, the open list's own query would be fetched again and get a 404. `exact` refreshes only the overview. After deleting an item, the open list still exists and should refresh.

</details>

<details>
<summary><b>48. Why are the icons hidden with opacity and not <code>display: none</code>?</b></summary>

`display: none` removes them from the Tab order, so keyboard users could never reach them. With opacity they can get focus, and then they show. It can also be animated smoothly.

</details>

## Tests and CI

<details>
<summary><b>49. Why fake <code>fetch</code>, and not <code>useAuth</code> or <code>api.ts</code>?</b></summary>

`fetch` is the edge of our app. Everything before it runs for real: forms, provider, routes, token refresh. Faking our own code would skip the parts most likely to break.

</details>

<details>
<summary><b>50. Why <code>npm ci</code> and not <code>npm install</code>?</b></summary>

It installs exactly what `package-lock.json` says, and fails if that file does not match `package.json`. So CI tests the same versions everyone has.

</details>

<details>
<summary><b>51. Why run the checks in CI if you run them on your computer?</b></summary>

CI starts clean and never forgets. It finds a file you did not commit, or something that works only on your machine.

</details>

<details>
<summary><b>52. Why run CI again on <code>main</code> after a merge?</b></summary>

Two pull requests can each pass alone and break together.

</details>
