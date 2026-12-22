import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import { Toaster } from "@/components/ui/sonner"
import { QueryProvider } from "@/lib/QueryProvider"
import { AuthProvider } from "@/features/auth/AuthProvider"
import { GuestRoute } from "@/routes/GuestRoute"
import { LoginRedirect } from "@/routes/LoginRedirect"
import { AppLayout } from "@/routes/AppLayout"
import { HomePage } from "@/routes/HomePage"
import { ListPage } from "@/routes/ListPage"
import { ProtectedRoute } from "@/routes/ProtectedRoute"
import { RegisterPage } from "@/routes/RegisterPage"
import { SharedPage } from "@/routes/SharedPage"
import { SignInPage } from "@/routes/SignInPage"
import { AuthCallback } from "@/routes/AuthCallback"
import { InviteLinkRedirect } from "@/routes/InviteLinkRedirect"
import { InvitePage } from "@/routes/InvitePage"

function App() {
  return (
    // Without transitions, so the search box (its text is in the URL) updates at once (DECISIONS.md D54).
    <BrowserRouter useTransitions={false}>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallback />} />
          {/* Outside the guards, so the token is saved before a signed-out user is sent to sign in. */}
          <Route path="/invite/:token" element={<InviteLinkRedirect />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<QueryProvider />}>
              <Route path="/invite" element={<InvitePage />} />
              <Route path="/" element={<AppLayout />}>
                <Route index element={<HomePage />} />
                <Route path="shared" element={<SharedPage />} />
                <Route path="lists/:listId" element={<ListPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="/login" element={<LoginRedirect />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
      <Toaster />
    </BrowserRouter>
  )
}

export default App
