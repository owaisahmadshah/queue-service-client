import { RouterProvider } from "react-router-dom"
import { AuthProvider } from "@/contexts/AuthContext"
import { ErrorBoundary } from "@/components/shared/ErrorBoundary"
import { ToastProvider } from "@/components/shared/ToastProvider"
import { router } from "@/routes/router"

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  )
}
