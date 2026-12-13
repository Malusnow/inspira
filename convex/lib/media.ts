import { ConvexError } from "convex/values"

import type { Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import {
  MEDIA_IMAGE_MAX_BYTES,
  MEDIA_IMAGE_MIME_TYPES,
  MEDIA_PAGE_HTML_MAX_BYTES,
  NOTE_MEDIA_REFERENCE_PREFIX,
  type MediaAssetKind,
  type MediaAssetUsage,
  type RequestMediaUploadInput
} from "../../packages/contracts/src/index"

export function extractNoteMediaAssetIds(content: string) {
  const ids = new Set<string>()
  const escapedPrefix = NOTE_MEDIA_REFERENCE_PREFIX.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  )
  const pattern = new RegExp(
    `!\\[[^\\]]*\\]\\(${escapedPrefix}([^\\s)]+)\\)`,
    "g"
  )

  for (const match of content.matchAll(pattern)) {
    ids.add(match[1])
  }

  return Array.from(ids)
}

const CLEANUP_DELAY_MS = 24 * 60 * 60 * 1000

export async function createAvailableMediaAsset(
  ctx: MutationCtx,
  args: {
    ownerId: string
    storageId: Id<"_storage">
    kind: MediaAssetKind
    mimeType: string
    byteSize: number
    usage: MediaAssetUsage
    sourceUrl?: string
    now?: number
  }
) {
  const now = args.now ?? Date.now()

  return await ctx.db.insert("mediaAssets", {
    ownerId: args.ownerId,
    storageId: args.storageId,
    kind: args.kind,
    mimeType: args.mimeType,
    byteSize: args.byteSize,
    status: "available",
    usage: args.usage,
    sourceUrl: args.sourceUrl,
    createdAt: now,
    updatedAt: now
  })
}

export async function markAssetsForCleanup(
  ctx: MutationCtx,
  ownerId: string,
  assetIds: Array<Id<"mediaAssets"> | undefined>,
  now = Date.now()
) {
  const uniqueIds = Array.from(
    new Set(assetIds.filter((id): id is Id<"mediaAssets"> => Boolean(id)))
  )

  for (const assetId of uniqueIds) {
    const asset = await ctx.db.get(assetId)

    if (!asset || asset.ownerId !== ownerId || asset.status !== "available") {
      continue
    }

    if (await isAssetReferenced(ctx, ownerId, assetId)) {
      continue
    }

    await ctx.db.patch(assetId, {
      status: "pendingCleanup",
      cleanupAfter: now + CLEANUP_DELAY_MS,
      updatedAt: now
    })
  }
}

export function mediaAssetIdsFromContent(
  ctx: QueryCtx | MutationCtx,
  content: string
) {
  return extractNoteMediaAssetIds(content)
    .map((id) => ctx.db.normalizeId("mediaAssets", id))
    .filter((id): id is Id<"mediaAssets"> => Boolean(id))
}

export async function isAssetReferenced(
  ctx: QueryCtx | MutationCtx,
  ownerId: string,
  assetId: Id<"mediaAssets">
) {
  const directReference = await ctx.db
    .query("inspirations")
    .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
    .filter((q) =>
      q.or(
        q.eq(q.field("primaryAssetId"), assetId),
        q.eq(q.field("mediaStatus"), "available")
      )
    )
    .first()

  if (directReference?.primaryAssetId === assetId) {
    return true
  }

  const snapshots = await ctx.db
    .query("pageSnapshots")
    .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
    .collect()

  if (
    snapshots.some(
      (snapshot) =>
        snapshot.htmlAssetId === assetId || snapshot.previewAssetId === assetId
    )
  ) {
    return true
  }

  const rows = await ctx.db
    .query("inspirations")
    .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
    .collect()

  return rows.some((row) =>
    mediaAssetIdsFromContent(ctx, row.content).some((id) => id === assetId)
  )
}

export function validateMediaUploadIntent(
  input: {
    kind: string
    usage: string
    mimeType: string
    byteSize: number
    sourceUrl?: string
  },
  code: "INVALID_INPUT" | "SOURCE_UNAVAILABLE" = "INVALID_INPUT"
): RequestMediaUploadInput {
  const isPageHtml =
    input.kind === "pageHtml" && input.usage === "pageSnapshotHtml"
  const isImage =
    (input.kind === "image" && input.usage === "captureImage") ||
    (input.kind === "noteImage" && input.usage === "noteEmbed") ||
    (input.kind === "pagePreview" && input.usage === "pageSnapshotPreview")
  if (!isPageHtml && !isImage)
    throw new ConvexError({
      code,
      message: "Media kind and usage do not match."
    })
  if (
    isPageHtml
      ? input.mimeType !== "text/html"
      : !(MEDIA_IMAGE_MIME_TYPES as readonly string[]).includes(input.mimeType)
  )
    throw new ConvexError({ code, message: "Unsupported media type." })
  if (
    !Number.isFinite(input.byteSize) ||
    input.byteSize <= 0 ||
    input.byteSize >
      (isPageHtml ? MEDIA_PAGE_HTML_MAX_BYTES : MEDIA_IMAGE_MAX_BYTES)
  )
    throw new ConvexError({
      code,
      message: "Media file is too large or empty."
    })
  return input as RequestMediaUploadInput
}
