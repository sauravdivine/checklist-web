// A pending invite, as the owner sees it (GET /lists/:listId/invites).
// "account": the email has an account, the invite waits in their inbox. "link": no account yet, they need the link.
export type Invite = {
  id: string
  email: string
  kind: "account" | "link"
  expiresAt: string
  createdAt: string
}

// POST /lists/:listId/invites. `link` is only there for kind "link", and only in this answer:
// the server keeps a hash of it, so it can never be shown again.
export type CreatedInvite = Invite & { link: string | null }

// An invite sent to me (GET /invites), newest first. Only "account" invites: link invites come through the link.
export type InboxInvite = {
  id: string
  createdAt: string
  list: { id: string; title: string }
  invitedBy: { id: string; name: string }
}
