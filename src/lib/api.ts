// TODO(owner): the API client. Rules: PLAN.md, "Rules for api.ts and the auth provider".
//
// 1. Base URL from import.meta.env.VITE_API_URL, JSON in and out, credentials: "include".
// 2. Access token in a module variable (never localStorage), sent as "Authorization: Bearer".
// 3. An ApiError with the status and the message. The server's message is a string or a string[].
// 4. A 204 has no body, so do not parse it.
// 5. On a 401 from a protected route: refresh, then retry the request once.
//    A 401 from /auth/login means a wrong password, so it must not trigger a refresh.
// 6. Only one /auth/refresh at a time: every caller awaits the same promise.

export type ApiErrorBody = {
  statusCode: number
  message: string | string[]
  error: string
}

export const api: <T>(path: string, init?: RequestInit) => Promise<T> = () =>
  Promise.reject(new Error("api() is not written yet (src/lib/api.ts)"))
