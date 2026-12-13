import { ConvexError, v } from "convex/values"

import { mutation, query } from "./_generated/server"
import { requireOwner } from "./lib/auth"
import { isAssetReferenced, validateMediaUploadIntent } from "./lib/media"

const mediaIntentArgs = {
  usage: v.string(),
  kind: v.string(),
  mimeType: v.string(),
  byteSize: v.number(),
  sourceUrl: v.optional(v.string())
}

export const requestUpload = mutation({
  args: mediaIntentArgs,
  handler: async (ctx, args) => {
    await requireOwner(ctx)
    validateMediaUploadIntent(args)

    return {
      uploadUrl: await ctx.storage.generateUploadUrl()
    }
  }
})

export const finalizeUpload = mutation({
  args: {
    storageId: v.id("_storage"),
    ...mediaIntentArgs
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const intent = validateMediaUploadIntent(args)
    const stored = await ctx.db.system.get(args.storageId)

    if (!stored) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Uploaded file is not available."
      })
    }

    if (stored.size !== intent.byteSize) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Uploaded file size does not match."
      })
    }

    if (stored.contentType && stored.contentType !== intent.mimeType) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Uploaded file type does not match."
      })
    }

    const now = Date.now()
    const assetId = await ctx.db.insert("mediaAssets", {
      ownerId,
      storageId: args.storageId,
      kind: intent.kind,
      mimeType: intent.mimeType,
      byteSize: intent.byteSize,
      status: "available",
      usage: intent.usage,
      sourceUrl: intent.sourceUrl,
      createdAt: now,
      updatedAt: now
    })

    return { assetId }
  }
})

export const getAssetUrl = query({
  args: {
    assetId: v.id("mediaAssets")
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const asset = await ctx.db.get(args.assetId)

    if (
      !asset ||
      asset.ownerId !== ownerId ||
      asset.status !== "available" ||
      !asset.storageId
    ) {
      return null
    }

    const url = await ctx.storage.getUrl(asset.storageId)

    if (!url) return null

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
      url
    }
  }
})

export const getAssetUrls = query({
  args: {
    assetIds: v.array(v.id("mediaAssets"))
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const result: Record<string, string> = {}

    for (const assetId of args.assetIds) {
      const asset = await ctx.db.get(assetId)

      if (
        !asset ||
        asset.ownerId !== ownerId ||
        asset.status !== "available" ||
        !asset.storageId
      ) {
        continue
      }

      const url = await ctx.storage.getUrl(asset.storageId)
      if (url) result[asset._id] = url
    }

    return result
  }
})

export const cleanupPending = mutation({
  args: {
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const now = Date.now()
    const limit = Math.min(Math.max(args.limit ?? 20, 1), 100)
    const assets = await ctx.db
      .query("mediaAssets")
      .withIndex("by_owner_status_cleanupAfter", (q) =>
        q.eq("ownerId", ownerId).eq("status", "pendingCleanup")
      )
      .take(limit)
    let deleted = 0

    for (const asset of assets) {
      if ((asset.cleanupAfter ?? 0) > now) continue
      if (await isAssetReferenced(ctx, ownerId, asset._id)) continue

      if (asset.storageId) {
        await ctx.storage.delete(asset.storageId)
      }

      await ctx.db.patch(asset._id, {
        status: "deleted",
        updatedAt: now
      })
      deleted += 1
    }

    return { deleted }
  }
})
