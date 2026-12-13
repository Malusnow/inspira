import { ConvexError, v } from "convex/values"

import type {
  CaptureRequest,
  CaptureResult
} from "../packages/contracts/src/index"
import { internal } from "./_generated/api"
import type { Id } from "./_generated/dataModel"
import {
  action,
  internalMutation,
  internalQuery,
  mutation
} from "./_generated/server"
import type { MutationCtx, QueryCtx } from "./_generated/server"
import { requireOwner } from "./lib/auth"
import { captureArgs, cleanCapture, hashCapturePayload } from "./lib/captures"
import {
  createAvailableMediaAsset,
  validateMediaUploadIntent
} from "./lib/media"
import {
  resolveOwnedWorkspaceIds,
  syncWorkspaceMemberships,
  touchWorkspaces
} from "./lib/workspaces"

const storedMediaArgs = {
  storageId: v.id("_storage"),
  mimeType: v.string(),
  byteSize: v.number()
}

type StoredMedia = {
  storageId: Id<"_storage">
  mimeType: string
  byteSize: number
}

async function findCaptureResult(
  ctx: QueryCtx | MutationCtx,
  ownerId: string,
  clientRequestId: string,
  payloadHash: string
): Promise<CaptureResult | null> {
  const existing = await ctx.db
    .query("captureAttempts")
    .withIndex("by_owner_clientRequestId", (q) =>
      q.eq("ownerId", ownerId).eq("clientRequestId", clientRequestId)
    )
    .first()
  if (!existing) return null
  if (existing.payloadHash !== payloadHash)
    throw new ConvexError({
      code: "REQUEST_CONFLICT",
      message: "This request id was already used for different content."
    })
  return { inspirationId: existing.inspirationId, created: false }
}

// 三种采集共用一次事务：检查重试、写内容、归属和请求结果。
async function saveCapture(
  ctx: MutationCtx,
  ownerId: string,
  request: CaptureRequest,
  payloadHash: string,
  stored?: StoredMedia
): Promise<CaptureResult> {
  const existing = await findCaptureResult(
    ctx,
    ownerId,
    request.clientRequestId,
    payloadHash
  )
  if (existing) return existing
  const workspaceIds = await resolveOwnedWorkspaceIds(
    ctx,
    ownerId,
    request.workspaceIds
  )
  const now = Date.now()
  const assetId = stored
    ? await createAvailableMediaAsset(ctx, {
        ownerId,
        ...stored,
        kind: request.kind === "page" ? "pageHtml" : "image",
        usage: request.kind === "page" ? "pageSnapshotHtml" : "captureImage",
        sourceUrl:
          request.kind === "page" ? request.sourceUrl : request.imageUrl,
        now
      })
    : undefined
  const inspirationId = await ctx.db.insert("inspirations", {
    ownerId,
    type: request.kind,
    title:
      request.pageTitle ??
      (request.kind === "image" ? request.imageUrl : request.sourceUrl) ??
      "",
    content:
      request.kind === "quote"
        ? request.selectedText!
        : request.kind === "image"
          ? request.imageUrl!
          : request.description ?? request.sourceUrl!,
    notes: request.note,
    tags: request.tags,
    sourceUrl: request.sourceUrl,
    selectedText: request.kind === "quote" ? request.selectedText : undefined,
    primaryAssetId: request.kind === "image" ? assetId : undefined,
    mediaStatus: stored ? "available" : undefined,
    capturedAt: request.capturedAt ?? now,
    createdAt: now,
    updatedAt: now
  })
  await syncWorkspaceMemberships(ctx, ownerId, inspirationId, workspaceIds)
  if (request.kind === "page" && assetId) {
    const snapshotId = await ctx.db.insert("pageSnapshots", {
      ownerId,
      inspirationId,
      htmlAssetId: assetId,
      originalUrl: request.sourceUrl!,
      capturedAt: request.capturedAt ?? now,
      createdAt: now
    })
    await ctx.db.patch(inspirationId, { pageSnapshotId: snapshotId })
  }
  await ctx.db.insert("captureAttempts", {
    ownerId,
    clientRequestId: request.clientRequestId,
    payloadHash,
    status: "succeeded",
    inspirationId,
    createdAt: now
  })
  await touchWorkspaces(ctx, workspaceIds)
  return { inspirationId, created: true }
}

export const capture = mutation({
  args: captureArgs,
  handler: async (ctx, args): Promise<CaptureResult> => {
    const ownerId = await requireOwner(ctx)
    const request = cleanCapture(args)
    if (request.kind !== "quote")
      throw new ConvexError({
        code: "SOURCE_UNAVAILABLE",
        message: "Page and image captures require the managed capture endpoint."
      })
    return saveCapture(ctx, ownerId, request, await hashCapturePayload(request))
  }
})

export const captureManaged = action({
  args: captureArgs,
  handler: async (ctx, args): Promise<CaptureResult> => {
    const ownerId = await requireOwner(ctx)
    const request = cleanCapture(args)
    if (request.kind === "quote")
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Managed capture supports page and image only."
      })
    const payloadHash = await hashCapturePayload(request)
    const existing = await ctx.runQuery(
      internal.captures.getCaptureAttemptResult,
      {
        ownerId,
        clientRequestId: request.clientRequestId,
        payloadHash
      }
    )
    if (existing) return existing

    let blob: Blob
    if (request.kind === "page") {
      if (!request.snapshotHtml)
        throw new ConvexError({
          code: "SOURCE_UNAVAILABLE",
          message: "Page snapshot is not available."
        })
      blob = new Blob([request.snapshotHtml], { type: "text/html" })
    } else {
      let response: Response
      try {
        response = await fetch(request.imageUrl!)
      } catch {
        throw new ConvexError({
          code: "SOURCE_UNAVAILABLE",
          message: "Image could not be fetched."
        })
      }
      if (!response.ok)
        throw new ConvexError({
          code: "SOURCE_UNAVAILABLE",
          message: "Image could not be fetched."
        })
      blob = await response.blob()
    }
    const mimeType = blob.type.split(";")[0]
    validateMediaUploadIntent(
      {
        kind: request.kind === "page" ? "pageHtml" : "image",
        usage: request.kind === "page" ? "pageSnapshotHtml" : "captureImage",
        mimeType,
        byteSize: blob.size
      },
      "SOURCE_UNAVAILABLE"
    )
    const stored = {
      storageId: await ctx.storage.store(blob),
      mimeType,
      byteSize: blob.size
    }
    return ctx.runMutation(internal.captures.createManagedCapture, {
      ownerId,
      request: { ...request, kind: request.kind },
      payloadHash,
      stored
    })
  }
})

export const getCaptureAttemptResult = internalQuery({
  args: {
    ownerId: v.string(),
    clientRequestId: v.string(),
    payloadHash: v.string()
  },
  handler: (ctx, args): Promise<CaptureResult | null> =>
    findCaptureResult(ctx, args.ownerId, args.clientRequestId, args.payloadHash)
})

export const createManagedCapture = internalMutation({
  args: {
    ownerId: v.string(),
    request: v.object({
      ...captureArgs,
      kind: v.union(v.literal("page"), v.literal("image")),
      tags: v.array(v.string()),
      workspaceIds: v.array(v.string())
    }),
    payloadHash: v.string(),
    stored: v.object(storedMediaArgs)
  },
  handler: (ctx, args): Promise<CaptureResult> =>
    saveCapture(ctx, args.ownerId, args.request, args.payloadHash, args.stored)
})
