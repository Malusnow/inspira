import { ConvexError, v } from "convex/values"

import {
  CAPTURE_CLIENT_REQUEST_ID_MAX_LENGTH,
  CAPTURE_DESCRIPTION_MAX_LENGTH,
  CAPTURE_IMAGE_URL_MAX_LENGTH,
  CAPTURE_KINDS,
  CAPTURE_NOTE_MAX_LENGTH,
  CAPTURE_PAGE_TITLE_MAX_LENGTH,
  CAPTURE_SELECTED_TEXT_MAX_LENGTH,
  CAPTURE_SOURCE_URL_MAX_LENGTH,
  MEDIA_PAGE_HTML_MAX_BYTES,
  type CaptureKind,
  type CaptureRequest,
  type CaptureRequestInput
} from "../../packages/contracts/src/index"
import { cleanTags, cleanText } from "./inspirations"
import { cleanWorkspaceIds } from "./workspaces"

// 参数类型由 Convex 校验，写入规则在本模块处理。
export const captureArgs = {
  clientRequestId: v.string(),
  kind: v.string(),
  sourceUrl: v.optional(v.string()),
  pageTitle: v.optional(v.string()),
  description: v.optional(v.string()),
  selectedText: v.optional(v.string()),
  imageUrl: v.optional(v.string()),
  snapshotHtml: v.optional(v.string()),
  note: v.optional(v.string()),
  workspaceIds: v.optional(v.array(v.string())),
  tags: v.optional(v.array(v.string())),
  capturedAt: v.optional(v.number())
}

function cleanCaptureUrl(
  value: string | undefined,
  maxLength: number,
  field: string
) {
  const trimmed = cleanText(value, maxLength)

  if (!trimmed) {
    return undefined
  }

  let parsedUrl: URL

  try {
    parsedUrl = new URL(trimmed)
  } catch {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `${field} must be an absolute URL.`
    })
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `${field} must use the http or https protocol.`
    })
  }

  return trimmed
}

export function cleanCapture(input: CaptureRequestInput): CaptureRequest {
  if (!CAPTURE_KINDS.some((kind) => kind === input.kind)) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `kind must be one of ${CAPTURE_KINDS.join(", ")}.`
    })
  }

  const clientRequestId = cleanText(
    input.clientRequestId,
    CAPTURE_CLIENT_REQUEST_ID_MAX_LENGTH
  )

  if (!clientRequestId) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: "clientRequestId is required."
    })
  }

  const sourceUrl = cleanCaptureUrl(
    input.sourceUrl,
    CAPTURE_SOURCE_URL_MAX_LENGTH,
    "sourceUrl"
  )
  const selectedText = cleanText(
    input.selectedText,
    CAPTURE_SELECTED_TEXT_MAX_LENGTH
  )
  const imageUrl = cleanCaptureUrl(
    input.imageUrl,
    CAPTURE_IMAGE_URL_MAX_LENGTH,
    "imageUrl"
  )

  if (input.kind === "page" && !sourceUrl) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: "sourceUrl is required for a page capture."
    })
  }

  if (input.kind === "quote") {
    if (!selectedText) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "selectedText is required for a quote capture."
      })
    }

    if (!sourceUrl) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "sourceUrl is required for a quote capture."
      })
    }
  }

  if (input.kind === "image" && !imageUrl) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: "imageUrl is required for an image capture."
    })
  }

  const snapshotHtml = cleanText(input.snapshotHtml, MEDIA_PAGE_HTML_MAX_BYTES)

  if (input.capturedAt !== undefined && !Number.isFinite(input.capturedAt)) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: "capturedAt must be a finite timestamp."
    })
  }

  return {
    clientRequestId,
    kind: input.kind as CaptureKind,
    sourceUrl,
    pageTitle: cleanText(input.pageTitle, CAPTURE_PAGE_TITLE_MAX_LENGTH),
    description: cleanText(input.description, CAPTURE_DESCRIPTION_MAX_LENGTH),
    selectedText,
    imageUrl,
    snapshotHtml,
    note: cleanText(input.note, CAPTURE_NOTE_MAX_LENGTH),
    workspaceIds: cleanWorkspaceIds(input),
    tags: cleanTags(input.tags),
    capturedAt: input.capturedAt
  }
}

// 指纹忽略客户端时间，归属排序后计算，避免重试误判。
export async function hashCapturePayload(request: CaptureRequest) {
  const payload = JSON.stringify({
    kind: request.kind,
    sourceUrl: request.sourceUrl ?? null,
    pageTitle: request.pageTitle ?? null,
    description: request.description ?? null,
    selectedText: request.selectedText ?? null,
    imageUrl: request.imageUrl ?? null,
    snapshotHtml: request.snapshotHtml ?? null,
    note: request.note ?? null,
    workspaceIds: [...request.workspaceIds].sort(),
    tags: request.tags
  })
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(payload)
  )

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}
