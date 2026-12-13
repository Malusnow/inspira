import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

// 五种内容共用一张表，便于统一查询；插件只创建网页、图片和引用。
const inspirationType = v.union(
  v.literal("page"),
  v.literal("image"),
  v.literal("quote"),
  v.literal("note"),
  v.literal("video")
)

const mediaAssetKind = v.union(
  v.literal("image"),
  v.literal("pageHtml"),
  v.literal("pagePreview"),
  v.literal("noteImage")
)

const mediaAssetUsage = v.union(
  v.literal("captureImage"),
  v.literal("pageSnapshotHtml"),
  v.literal("pageSnapshotPreview"),
  v.literal("noteEmbed")
)

const mediaAssetStatus = v.union(
  v.literal("uploading"),
  v.literal("available"),
  v.literal("failed"),
  v.literal("pendingCleanup"),
  v.literal("deleted")
)

export default defineSchema({
  inspirations: defineTable({
    ownerId: v.string(),
    type: inspirationType,
    title: v.optional(v.string()),
    content: v.string(),
    notes: v.optional(v.string()),
    tags: v.array(v.string()),
    sourceUrl: v.optional(v.string()),
    primaryAssetId: v.optional(v.id("mediaAssets")),
    pageSnapshotId: v.optional(v.id("pageSnapshots")),
    mediaStatus: v.optional(mediaAssetStatus),
    selectedText: v.optional(v.string()),
    capturedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_owner_createdAt", ["ownerId", "createdAt"]),
  mediaAssets: defineTable({
    ownerId: v.string(),
    storageId: v.optional(v.id("_storage")),
    kind: mediaAssetKind,
    mimeType: v.string(),
    byteSize: v.number(),
    status: mediaAssetStatus,
    usage: mediaAssetUsage,
    sourceUrl: v.optional(v.string()),
    cleanupAfter: v.optional(v.number()),
    failureCode: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_owner_createdAt", ["ownerId", "createdAt"])
    .index("by_owner_status_cleanupAfter", [
      "ownerId",
      "status",
      "cleanupAfter"
    ]),
  pageSnapshots: defineTable({
    ownerId: v.string(),
    inspirationId: v.id("inspirations"),
    htmlAssetId: v.id("mediaAssets"),
    previewAssetId: v.optional(v.id("mediaAssets")),
    originalUrl: v.string(),
    capturedAt: v.number(),
    createdAt: v.number()
  })
    .index("by_owner_inspiration", ["ownerId", "inspirationId"])
    .index("by_owner_createdAt", ["ownerId", "createdAt"]),
  // 仅记录成功的采集；先读后写配合事务重试，保证同一 owner、请求 ID 不重复创建。
  captureAttempts: defineTable({
    ownerId: v.string(),
    clientRequestId: v.string(),
    payloadHash: v.string(),
    status: v.literal("succeeded"),
    inspirationId: v.id("inspirations"),
    createdAt: v.number()
  }).index("by_owner_clientRequestId", ["ownerId", "clientRequestId"]),
  workspaces: defineTable({
    ownerId: v.string(),
    name: v.string(),
    nameKey: v.string(),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_owner_createdAt", ["ownerId", "createdAt"])
    .index("by_owner_nameKey", ["ownerId", "nameKey"]),
  // 多工作区归属表；owner 用于隔离查询，先读后写配合事务重试避免重复关系。
  workspaceMemberships: defineTable({
    ownerId: v.string(),
    inspirationId: v.id("inspirations"),
    workspaceId: v.id("workspaces"),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_owner_workspace_createdAt", [
      "ownerId",
      "workspaceId",
      "createdAt"
    ])
    .index("by_owner_inspiration", ["ownerId", "inspirationId"])
    .index("by_owner_inspiration_workspace", [
      "ownerId",
      "inspirationId",
      "workspaceId"
    ]),
  userInitializations: defineTable({
    ownerId: v.string(),
    starterNotesSeededAt: v.optional(v.number()),
    starterNotesVersion: v.optional(v.number())
  }).index("by_owner", ["ownerId"])
})
