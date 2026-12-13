import { ConvexError } from "convex/values"

export type ServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string }

export async function runService<T>(
  operation: () => Promise<T>,
  fallback: string
): Promise<ServiceResult<T>> {
  try {
    return { ok: true, value: await operation() }
  } catch (error) {
    const data = error instanceof ConvexError ? error.data : undefined
    const isUnauthenticated =
      data &&
      typeof data === "object" &&
      "code" in data &&
      data.code === "UNAUTHENTICATED"
    return {
      ok: false,
      message: isUnauthenticated ? "登录已失效，请重新登录。" : fallback
    }
  }
}
