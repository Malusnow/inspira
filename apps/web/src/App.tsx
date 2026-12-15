import { useUser } from "@clerk/react"

import { AppRoutes } from "./app/AppRoutes"
import { BackendAuthBoundary } from "./app/BackendAuthBoundary"
import { LoadingPage } from "./components/Loading"
import { LandingPage } from "./features/landing/LandingPage"
import { useStarterNotesInitialization } from "./features/all/useStarterNotesInitialization"

function AuthenticatedApp() {
  useStarterNotesInitialization()

  return <AppRoutes />
}

export default function App() {
  const { isLoaded, isSignedIn, user } = useUser()

  if (!isLoaded) {
    return <LoadingPage />
  }

  if (!isSignedIn || !user) {
    return <LandingPage />
  }

  return (
    <BackendAuthBoundary>
      <AuthenticatedApp />
    </BackendAuthBoundary>
  )
}
