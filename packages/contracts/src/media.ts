export const MEDIA_IMAGE_MAX_BYTES = 20 * 1024 * 1024
export const MEDIA_PAGE_HTML_MAX_BYTES = 2 * 1024 * 1024

export const MEDIA_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
] as const

export const MEDIA_ASSET_KINDS = [
  "image",
  "pageHtml",
  "pagePreview",
  "noteImage"
] as const

export const MEDIA_ASSET_USAGES = [
  "captureImage",
  "pageSnapshotHtml",
  "pageSnapshotPreview",
  "noteEmbed"
] as const

export const MEDIA_ASSET_STATUSES = [
  "uploading",
  "available",
  "failed",
  "pendingCleanup",
  "deleted"
] as const

export type MediaImageMimeType = (typeof MEDIA_IMAGE_MIME_TYPES)[number]
export type MediaAssetKind = (typeof MEDIA_ASSET_KINDS)[number]
export type MediaAssetUsage = (typeof MEDIA_ASSET_USAGES)[number]
export type MediaAssetStatus = (typeof MEDIA_ASSET_STATUSES)[number]

export interface MediaAssetView {
  id: string
  kind: MediaAssetKind
  mimeType: string
  byteSize: number
  status: MediaAssetStatus
  usage: MediaAssetUsage
  sourceUrl?: string
  url?: string
  createdAt: number
  updatedAt: number
}

export interface PageSnapshotView {
  id: string
  htmlAssetId: string
  htmlUrl?: string
  previewAssetId?: string
  previewUrl?: string
  originalUrl: string
  capturedAt: number
}

export interface RequestMediaUploadInput {
  usage: MediaAssetUsage
  kind: MediaAssetKind
  mimeType: string
  byteSize: number
  sourceUrl?: string
}

export interface RequestMediaUploadResult {
  uploadUrl: string
}

export interface FinalizeMediaUploadInput extends RequestMediaUploadInput {
  storageId: string
}

export interface FinalizeMediaUploadResult {
  assetId: string
}
