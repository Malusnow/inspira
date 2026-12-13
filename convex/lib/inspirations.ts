import { ConvexError } from "convex/values"

import type { Doc, Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import {
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_NOTES_MAX_LENGTH,
  NOTE_TAG_MAX_COUNT,
  NOTE_TAG_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
  type InspirationItem,
  type UpdateInspirationInput
} from "../../packages/contracts/src/index"
import { mediaAssetIdsFromContent } from "./media"
import { listWorkspaceMembershipsByInspiration } from "./workspaces"

export const STARTER_NOTES_VERSION = 1

export const starters: Array<
  Pick<InspirationItem, "title" | "content" | "tags">
> = [
  {
    title: "产品评审准备",
    content:
      "下周产品评审需要准备：\n1. 用户调研数据\n2. 竞品分析报告\n3. 原型演示与反馈收集",
    tags: ["product", "review"]
  },
  {
    title: "颜色是信息本身",
    content: "颜色不是视觉的附属品，它是信息本身。\n\n-- Josef Albers",
    tags: ["color", "design"]
  },
  {
    title: "尽可能少的设计",
    content: "好的设计是尽可能少的设计。\n\n-- Dieter Rams",
    tags: ["design", "quote"]
  },
  {
    title: "简单与复杂",
    content: "简单是终极的复杂。\n\n-- Leonardo da Vinci",
    tags: ["quote", "thinking"]
  }
]

export function cleanText(value: string | undefined, maxLength: number) {
  const trimmed = value?.trim()

  if (!trimmed) {
    return undefined
  }

  if (trimmed.length > maxLength) {
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `Text must be ${maxLength} characters or fewer.`
    })
  }

  return trimmed
}

export function cleanTags(tags: string[] = []) {
  const cleaned = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))]
  if (
    cleaned.length > NOTE_TAG_MAX_COUNT ||
    cleaned.some((tag) => tag.length > NOTE_TAG_MAX_LENGTH)
  )
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `Use at most ${NOTE_TAG_MAX_COUNT} tags, each up to ${NOTE_TAG_MAX_LENGTH} characters.`
    })
  return cleaned
}

export function cleanInspirationFields(
  args: Omit<UpdateInspirationInput, "id">
) {
  const patch: {
    title?: string
    content?: string
    notes?: string
    tags?: string[]
  } = {}
  if (args.title !== undefined)
    patch.title = cleanText(args.title, NOTE_TITLE_MAX_LENGTH)
  if (args.notes !== undefined)
    patch.notes = cleanText(args.notes, NOTE_NOTES_MAX_LENGTH)
  if (args.tags !== undefined) patch.tags = cleanTags(args.tags)
  if (args.content !== undefined) {
    const content = args.content.trim()
    if (!content || content.length > NOTE_CONTENT_MAX_LENGTH) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: `Note content must contain 1 to ${NOTE_CONTENT_MAX_LENGTH} characters.`
      })
    }
    patch.content = content
  }
  return patch
}

export function toInspiration(
  doc: Doc<"inspirations">,
  workspaceIds: string[]
): InspirationItem {
  return {
    id: doc._id,
    type: doc.type,
    title: doc.title,
    content: doc.content,
    notes: doc.notes,
    tags: doc.tags,
    workspaceIds,
    sourceUrl: doc.sourceUrl,
    primaryAssetId: doc.primaryAssetId,
    pageSnapshotId: doc.pageSnapshotId,
    mediaStatus: doc.mediaStatus,
    selectedText: doc.selectedText,
    capturedAt: doc.capturedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  }
}

async function mediaView(
  ctx: QueryCtx | MutationCtx,
  assetId: Id<"mediaAssets">
) {
  const asset = await ctx.db.get(assetId)

  if (!asset || asset.status !== "available" || !asset.storageId) {
    return null
  }

  const url = await ctx.storage.getUrl(asset.storageId)

  return {
    id: asset._id,
    kind: asset.kind,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    status: asset.status,
    usage: asset.usage,
    sourceUrl: asset.sourceUrl,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
    url: url ?? undefined
  }
}

export async function hydrateInspiration(
  ctx: QueryCtx | MutationCtx,
  doc: Doc<"inspirations">
) {
  const memberships = await listWorkspaceMembershipsByInspiration(
    ctx,
    doc.ownerId,
    doc._id
  )
  const item = toInspiration(
    doc,
    memberships.map((membership) => membership.workspaceId)
  )
  const mediaAssets: NonNullable<typeof item.mediaAssets> = {}
  const embeddedIds = mediaAssetIdsFromContent(ctx, doc.content)

  for (const assetId of embeddedIds) {
    const view = await mediaView(ctx, assetId)
    if (view) mediaAssets[assetId] = view
  }

  if (doc.primaryAssetId) {
    const view = await mediaView(ctx, doc.primaryAssetId)
    if (view) {
      item.primaryAssetUrl = view.url
      mediaAssets[doc.primaryAssetId] = view
    }
  }

  if (doc.pageSnapshotId) {
    const snapshot = await ctx.db.get(doc.pageSnapshotId)

    if (snapshot && snapshot.ownerId === doc.ownerId) {
      const htmlAsset = await mediaView(ctx, snapshot.htmlAssetId)
      const previewAsset = snapshot.previewAssetId
        ? await mediaView(ctx, snapshot.previewAssetId)
        : null

      if (htmlAsset) mediaAssets[snapshot.htmlAssetId] = htmlAsset
      if (snapshot.previewAssetId && previewAsset) {
        mediaAssets[snapshot.previewAssetId] = previewAsset
      }

      item.pageSnapshot = {
        id: snapshot._id,
        htmlAssetId: snapshot.htmlAssetId,
        htmlUrl: htmlAsset?.url,
        previewAssetId: snapshot.previewAssetId,
        previewUrl: previewAsset?.url,
        originalUrl: snapshot.originalUrl,
        capturedAt: snapshot.capturedAt
      }
    }
  }

  if (Object.keys(mediaAssets).length > 0) {
    item.mediaAssets = mediaAssets
  }

  return item
}
