import { paginationOptsValidator } from "convex/server"
import { ConvexError, v } from "convex/values"

import type { Doc, Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"
import { mutation, query } from "./_generated/server"
import { requireOwner } from "./lib/auth"
import { hydrateInspiration } from "./lib/inspirations"
import {
  cleanWorkspaceName,
  touchWorkspaces,
  workspaceItemUnavailableError,
  workspaceUnavailableError
} from "./lib/workspaces"

const PREVIEW_ITEM_LIMIT = 3
// 总览和选择器最多读取 500 项；详情分页，删除不受此上限限制。
const WORKSPACE_ITEM_LIMIT = 500

async function getOwnedWorkspace(
  ctx: QueryCtx | MutationCtx,
  id: Id<"workspaces">,
  ownerId: string
) {
  const workspace = await ctx.db.get(id)

  if (!workspace || workspace.ownerId !== ownerId) {
    throw workspaceUnavailableError()
  }

  return workspace
}

async function getAssetUrl(
  ctx: QueryCtx,
  assetId: Id<"mediaAssets"> | undefined
) {
  if (!assetId) return undefined

  const asset = await ctx.db.get(assetId)
  if (!asset || asset.status !== "available" || !asset.storageId) {
    return undefined
  }

  return (await ctx.storage.getUrl(asset.storageId)) ?? undefined
}

async function toPreviewItem(
  ctx: QueryCtx,
  ownerId: string,
  doc: Doc<"inspirations">
) {
  const snapshot = doc.pageSnapshotId
    ? await ctx.db.get(doc.pageSnapshotId)
    : null

  return {
    id: doc._id,
    type: doc.type,
    title: doc.title,
    text: doc.content,
    primaryAssetUrl: await getAssetUrl(ctx, doc.primaryAssetId),
    pageSnapshotUrl:
      snapshot && snapshot.ownerId === ownerId
        ? await getAssetUrl(ctx, snapshot.htmlAssetId)
        : undefined,
    createdAt: doc.createdAt
  }
}

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireOwner(ctx)
    const workspaces = await ctx.db
      .query("workspaces")
      .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(WORKSPACE_ITEM_LIMIT)

    // 每区按归属计数，只为最新三条内容补充预览。
    return await Promise.all(
      workspaces.map(async (workspace) => {
        const memberships = await ctx.db
          .query("workspaceMemberships")
          .withIndex("by_owner_workspace_createdAt", (q) =>
            q.eq("ownerId", ownerId).eq("workspaceId", workspace._id)
          )
          .order("desc")
          .take(WORKSPACE_ITEM_LIMIT)
        const previewItems = await Promise.all(
          memberships.slice(0, PREVIEW_ITEM_LIMIT).map(async (membership) => {
            const item = await ctx.db.get(membership.inspirationId)

            if (!item || item.ownerId !== ownerId) {
              return null
            }

            return await toPreviewItem(ctx, ownerId, item)
          })
        )

        return {
          id: workspace._id,
          name: workspace.name,
          itemCount: memberships.length,
          preview: {
            items: previewItems.filter(
              (item): item is NonNullable<typeof item> => item !== null
            )
          },
          createdAt: workspace.createdAt,
          updatedAt: workspace.updatedAt
        }
      })
    )
  }
})

export const listOptions = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireOwner(ctx)
    const workspaces = await ctx.db
      .query("workspaces")
      .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(WORKSPACE_ITEM_LIMIT)

    return workspaces.map((workspace) => ({
      id: workspace._id,
      name: workspace.name
    }))
  }
})

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const name = cleanWorkspaceName(args.name)
    const nameKey = name.toLocaleLowerCase()
    const existingWorkspace = await ctx.db
      .query("workspaces")
      .withIndex("by_owner_nameKey", (q) =>
        q.eq("ownerId", ownerId).eq("nameKey", nameKey)
      )
      .first()

    if (existingWorkspace) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Workspace name already exists."
      })
    }

    const now = Date.now()

    return await ctx.db.insert("workspaces", {
      ownerId,
      name,
      nameKey,
      createdAt: now,
      updatedAt: now
    })
  }
})

export const getMetadata = query({
  args: { id: v.id("workspaces") },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const workspace = await getOwnedWorkspace(ctx, args.id, ownerId)

    return {
      id: workspace._id,
      name: workspace.name,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt
    }
  }
})

export const listItems = query({
  args: {
    id: v.id("workspaces"),
    paginationOpts: paginationOptsValidator
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const workspace = await getOwnedWorkspace(ctx, args.id, ownerId)
    const memberships = await ctx.db
      .query("workspaceMemberships")
      .withIndex("by_owner_workspace_createdAt", (q) =>
        q.eq("ownerId", ownerId).eq("workspaceId", workspace._id)
      )
      .order("desc")
      .paginate(args.paginationOpts)
    const docs = await Promise.all(
      memberships.page.map((membership) => ctx.db.get(membership.inspirationId))
    )
    const items = docs.filter(
      (doc): doc is Doc<"inspirations"> =>
        doc !== null && doc.ownerId === ownerId
    )

    return {
      ...memberships,
      page: await Promise.all(
        items.map((item) => hydrateInspiration(ctx, item))
      )
    }
  }
})

export const update = mutation({
  args: { id: v.id("workspaces"), name: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const workspace = await getOwnedWorkspace(ctx, args.id, ownerId)
    if (args.name === undefined) return workspace._id
    const name = cleanWorkspaceName(args.name)
    const nameKey = name.toLocaleLowerCase()

    if (nameKey === workspace.nameKey) {
      return workspace._id
    }

    const conflictingWorkspace = await ctx.db
      .query("workspaces")
      .withIndex("by_owner_nameKey", (q) =>
        q.eq("ownerId", ownerId).eq("nameKey", nameKey)
      )
      .first()

    if (conflictingWorkspace && conflictingWorkspace._id !== workspace._id) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Workspace name already exists."
      })
    }

    await ctx.db.patch(workspace._id, {
      name,
      nameKey,
      updatedAt: Date.now()
    })

    return workspace._id
  }
})

// 只删除工作区及其归属，保留灵感和其他工作区中的归属。
export const remove = mutation({
  args: { id: v.id("workspaces") },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const workspace = await getOwnedWorkspace(ctx, args.id, ownerId)

    // 删除全部归属，不沿用总览的读取上限。
    const memberships = await ctx.db
      .query("workspaceMemberships")
      .withIndex("by_owner_workspace_createdAt", (q) =>
        q.eq("ownerId", ownerId).eq("workspaceId", workspace._id)
      )
      .collect()
    for (const membership of memberships) await ctx.db.delete(membership._id)
    await ctx.db.delete(workspace._id)

    return workspace._id
  }
})

export const removeItem = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    inspirationId: v.id("inspirations")
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const workspace = await getOwnedWorkspace(ctx, args.workspaceId, ownerId)
    const item = await ctx.db.get(args.inspirationId)

    if (!item || item.ownerId !== ownerId) {
      throw workspaceItemUnavailableError()
    }

    const membership = await ctx.db
      .query("workspaceMemberships")
      .withIndex("by_owner_inspiration_workspace", (q) =>
        q
          .eq("ownerId", ownerId)
          .eq("inspirationId", item._id)
          .eq("workspaceId", workspace._id)
      )
      .first()
    if (!membership) throw workspaceItemUnavailableError()
    await ctx.db.delete(membership._id)

    await touchWorkspaces(ctx, [workspace._id])

    return item._id
  }
})
