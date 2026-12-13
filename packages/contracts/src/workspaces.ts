import type { InspirationType } from "./content"
import type { InspirationItem } from "./inspirations"

export const WORKSPACE_NAME_MAX_LENGTH = 60
export const INSPIRATION_WORKSPACE_MAX_COUNT = 12

export interface WorkspacePreviewItem {
  id: string
  type: InspirationType
  title?: string
  text?: string
  primaryAssetUrl?: string
  pageSnapshotUrl?: string
  createdAt: number
}

export interface WorkspacePreview {
  items: WorkspacePreviewItem[]
}

export interface WorkspaceSummary {
  id: string
  name: string
  itemCount: number
  preview: WorkspacePreview
  createdAt: number
  updatedAt: number
}

export interface WorkspaceOption {
  id: string
  name: string
}

export interface WorkspaceDetail {
  id: string
  name: string
  items: InspirationItem[]
  createdAt: number
  updatedAt: number
}

export interface UpdateWorkspaceInput {
  id: string
  name?: string
}
