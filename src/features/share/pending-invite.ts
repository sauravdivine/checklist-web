// The token of an invite link, kept while the user signs in or registers (they may leave the app for Google).
// sessionStorage: it survives the Google redirect and a refresh, but only in this tab, and is gone when the tab closes.
// Not an auth token: alone it does nothing, the backend also needs the user signed in with the invited email.
const KEY = "invite-token"

// Each one in try/catch, like useTheme: storage can be blocked (private mode, browser settings),
// and the app must still work then. Without storage, the link still works for someone already signed in.

export function savePendingInvite(token: string): void {
  try {
    sessionStorage.setItem(KEY, token)
  } catch {
    // blocked: nothing to do
  }
}

export function readPendingInvite(): string | null {
  try {
    return sessionStorage.getItem(KEY) // null when there is none
  } catch {
    return null
  }
}

export function clearPendingInvite(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // blocked: there is nothing saved either
  }
}
