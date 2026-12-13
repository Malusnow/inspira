import type { InspirationType } from "./content"
import type {
  MediaAssetStatus,
  MediaAssetView,
  PageSnapshotView
} from "./media"

export const NOTE_TITLE_MAX_LENGTH = 120
export const NOTE_CONTENT_MAX_LENGTH = 10000
export const NOTE_NOTES_MAX_LENGTH = 5000
export const NOTE_TAG_MAX_COUNT = 12
export const NOTE_TAG_MAX_LENGTH = 40
export const NOTE_MEDIA_REFERENCE_PREFIX = "inspira-media:"

export interface CreateNoteInput {
  title?: string
  content: string
  notes?: string
  tags?: string[]
  workspaceIds?: string[]
}

export interface UpdateInspirationInput {
  id: string
  title?: string
  content?: string
  notes?: string
  tags?: string[]
  workspaceIds?: string[]
}

export interface InspirationItem {
  id: string
  type: InspirationType
  title?: string
  content: string
  notes?: string
  tags: string[]
  workspaceIds: string[]
  sourceUrl?: string
  primaryAssetId?: string
  primaryAssetUrl?: string
  pageSnapshotId?: string
  pageSnapshot?: PageSnapshotView
  mediaStatus?: MediaAssetStatus
  mediaAssets?: Record<string, MediaAssetView>
  selectedText?: string
  capturedAt?: number
  createdAt: number
  updatedAt: number
}
