import { SignOutButton } from "@clerk/react"
import { useConvexAuth } from "convex/react"
import type { ReactNode } from "react"
import { Button } from "tdesign-react"

import { LoadingPage } from "../components/Loading"

export function BackendAuthBoundary({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth()
  if (isLoading) return <LoadingPage />
  if (isAuthenticated) return children
  return (
    <main className="grid min-h-svh place-items-center bg-canvas p-6 text-ink">
      <section
        role="alert"
        className="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-6">
        <p>暂时无法验证登录状态，请重试或重新登录。</p>
        <div className="flex gap-3">
          <Button onClick={() => window.location.reload()}>重试</Button>
          <SignOutButton>
            <Button variant="outline">退出登录</Button>
          </SignOutButton>
        </div>
      </section>
    </main>
  )
}
