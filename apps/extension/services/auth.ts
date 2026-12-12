import { hasActiveSession } from "~/api/auth"
import type { AuthStatus } from "~/lib/messages"

export async function getAuthStatus(): Promise<AuthStatus> {
  try {
    return (await hasActiveSession()) ? "authenticated" : "anonymous"
  } catch {
    return "unknown"
  }
}
