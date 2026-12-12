import { CAPTURE_ERROR_CODES, type CaptureErrorCode } from "@inspira/contracts"

/** 插件识别到的登录状态。 */
export type AuthStatus = "authenticated" | "anonymous" | "unknown"

export type CaptureIntent =
  | { kind: "page" }
  | {
      kind: "quote"
      sourceUrl: string
      selectedText: string
      pageTitle?: string
    }
  | {
      kind: "image"
      imageUrl: string
      sourceUrl?: string
      pageTitle?: string
    }

/** Worker 执行一次采集后的结果。 */
export type CaptureOutcome =
  | { status: "saved"; inspirationId: string; created: boolean }
  | { status: "unauthorized" }
  | { status: "failed"; code: CaptureErrorCode; message: string }

export type ExtensionRequest =
  | { type: "auth-status" }
  | { type: "capture-intent"; intent: CaptureIntent }
  | {
      type: "update-details"
      inspirationId: string
      tags: string[]
      note?: string
    }

export type ExtensionResponse =
  | { ok: true; type: "auth-status"; authStatus: AuthStatus }
  | { ok: true; type: "capture-intent"; outcome: CaptureOutcome }
  | { ok: true; type: "update-details"; saved: boolean }
  | { ok: false; message: string }

/** 右键菜单暂存采集意图使用的 session storage key。 */
export const PENDING_CAPTURE_INTENT_KEY = "inspira_pending_capture_intent"

function isAuthStatus(value: unknown): value is AuthStatus {
  return (
    value === "authenticated" || value === "anonymous" || value === "unknown"
  )
}

function isCaptureErrorCode(value: unknown): value is CaptureErrorCode {
  return (
    typeof value === "string" &&
    (CAPTURE_ERROR_CODES as readonly string[]).includes(value)
  )
}

function isCaptureOutcome(value: unknown): value is CaptureOutcome {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const candidate = value as {
    status?: unknown
    inspirationId?: unknown
    created?: unknown
    code?: unknown
    message?: unknown
  }

  switch (candidate.status) {
    case "saved":
      return (
        typeof candidate.inspirationId === "string" &&
        candidate.inspirationId.trim().length > 0 &&
        typeof candidate.created === "boolean"
      )
    case "unauthorized":
      return true
    case "failed":
      return (
        isCaptureErrorCode(candidate.code) &&
        typeof candidate.message === "string"
      )
    default:
      return false
  }
}

export function isCaptureIntent(value: unknown): value is CaptureIntent {
  if (typeof value !== "object" || value === null) {
    return false
  }

  const candidate = value as {
    kind?: unknown
    sourceUrl?: unknown
    selectedText?: unknown
    pageTitle?: unknown
    imageUrl?: unknown
  }

  switch (candidate.kind) {
    case "page":
      return true
    case "quote":
      return (
        typeof candidate.sourceUrl === "string" &&
        typeof candidate.selectedText === "string" &&
        (candidate.pageTitle === undefined ||
          typeof candidate.pageTitle === "string")
      )
    case "image":
      return (
        typeof candidate.imageUrl === "string" &&
        (candidate.sourceUrl === undefined ||
          typeof candidate.sourceUrl === "string") &&
        (candidate.pageTitle === undefined ||
          typeof candidate.pageTitle === "string")
      )
    default:
      return false
  }
}

/** 校验发送给 Worker 的消息。 */
export function isExtensionRequest(
  message: unknown
): message is ExtensionRequest {
  if (typeof message !== "object" || message === null) {
    return false
  }

  const candidate = message as {
    type?: unknown
    intent?: unknown
    inspirationId?: unknown
    tags?: unknown
    note?: unknown
  }

  switch (candidate.type) {
    case "auth-status":
      return true
    case "capture-intent":
      return isCaptureIntent(candidate.intent)
    case "update-details":
      return (
        typeof candidate.inspirationId === "string" &&
        candidate.inspirationId.trim().length > 0 &&
        Array.isArray(candidate.tags) &&
        candidate.tags.every((tag) => typeof tag === "string") &&
        (candidate.note === undefined || typeof candidate.note === "string")
      )
    default:
      return false
  }
}

/** 校验 Worker 返回的消息。 */
export function isExtensionResponse(
  message: unknown
): message is ExtensionResponse {
  if (typeof message !== "object" || message === null) {
    return false
  }

  const candidate = message as {
    ok?: unknown
    type?: unknown
    message?: unknown
    authStatus?: unknown
    outcome?: unknown
    saved?: unknown
  }

  if (candidate.ok === false) {
    return typeof candidate.message === "string"
  }

  if (candidate.ok !== true) {
    return false
  }

  switch (candidate.type) {
    case "auth-status":
      return isAuthStatus(candidate.authStatus)
    case "capture-intent":
      return isCaptureOutcome(candidate.outcome)
    case "update-details":
      return typeof candidate.saved === "boolean"
    default:
      return false
  }
}
