import { useState } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Outlet } from "react-router"

import { ApiError } from "@/lib/api"

// Sits inside ProtectedRoute, so logging out removes it together with its cache.
// The next user on this browser never sees the last user's lists.
export function QueryProvider() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // A 4xx (like 404) gives the same answer again, so only retry server and network problems.
            retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status < 500),
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={client}>
      <Outlet />
    </QueryClientProvider>
  )
}
