import type { InspirationType } from "./content"
import { NOTE_CONTENT_MAX_LENGTH, NOTE_NOTES_MAX_LENGTH } from "./inspirations"

export type CaptureKind = Extract<InspirationType, "page" | "image" | "quote">

export const CAPTURE_KINDS: readonly CaptureKind[] = ["page", "image", "quote"]

export const CAPTURE_CLIENT_REQUEST_ID_MAX_LENGTH = 128
export const CAPTURE_SOURCE_URL_MAX_LENGTH = 2048
export const CAPTURE_PAGE_TITLE_MAX_LENGTH = 300
export const CAPTURE_DESCRIPTION_MAX_LENGTH = 1000
export const CAPTURE_IMAGE_URL_MAX_LENGTH = 2048
export const CAPTURE_SELECTED_TEXT_MAX_LENGTH = NOTE_CONTENT_MAX_LENGTH
export const CAPTURE_NOTE_MAX_LENGTH = NOTE_NOTES_MAX_LENGTH

export const CAPTURE_ERROR_CODES = [
  "UNAUTHENTICATED",
  "INVALID_INPUT",
  "WORKSPACE_UNAVAILABLE",
  "SOURCE_UNAVAILABLE",
  "REQUEST_CONFLICT",
  "TEMPORARY_FAILURE"
] as const

export type CaptureErrorCode = (typeof CAPTURE_ERROR_CODES)[number]

export interface CaptureRequestInput {
  clientRequestId?: string
  kind?: string
  sourceUrl?: string
  pageTitle?: string
  description?: string
  selectedText?: string
  imageUrl?: string
  snapshotHtml?: string
  note?: string
  workspaceIds?: string[]
  tags?: string[]
  capturedAt?: number
}

export interface CaptureRequest {
  clientRequestId: string
  kind: CaptureKind
  sourceUrl?: string
  pageTitle?: string
  description?: string
  selectedText?: string
  imageUrl?: string
  snapshotHtml?: string
  note?: string
  workspaceIds: string[]
  tags: string[]
  capturedAt?: number
}

export interface CaptureResult {
  inspirationId: string
  created: boolean
}
