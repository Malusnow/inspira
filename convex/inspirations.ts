import { paginationOptsValidator } from "convex/server"
import { ConvexError, v } from "convex/values"

import type { Id } from "./_generated/dataModel"
import { mutation, query } from "./_generated/server"
import type { MutationCtx, QueryCtx } from "./_generated/server"
import { requireOwner } from "./lib/auth"
import {
  cleanInspirationFields,
  hydrateInspiration,
  STARTER_NOTES_VERSION,
  starters
} from "./lib/inspirations"
import { markAssetsForCleanup, mediaAssetIdsFromContent } from "./lib/media"
import {
  cleanWorkspaceIds,
  listWorkspaceMembershipsByInspiration,
  resolveOwnedWorkspaceIds,
  syncWorkspaceMemberships,
  touchWorkspaces
} from "./lib/workspaces"

async function assertOwnedAvailableAssets(
  ctx: QueryCtx | MutationCtx,
  ownerId: string,
  assetIds: Id<"mediaAssets">[]
) {
  for (const assetId of assetIds) {
    const asset = await ctx.db.get(assetId)

    if (
      !asset ||
      asset.ownerId !== ownerId ||
      asset.status !== "available" ||
      asset.usage !== "noteEmbed"
    ) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Note media is not available."
      })
    }
  }
}

const createArgs = {
  title: v.optional(v.string()),
  content: v.string(),
  notes: v.optional(v.string()),
  tags: v.optional(v.array(v.string())),
  workspaceIds: v.optional(v.array(v.string()))
}

const updateArgs = {
  id: v.id("inspirations"),
  title: v.optional(v.string()),
  content: v.optional(v.string()),
  notes: v.optional(v.string()),
  tags: v.optional(v.array(v.string())),
  workspaceIds: v.optional(v.array(v.string()))
}

export const createNote = mutation({
  args: createArgs,
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const fields = cleanInspirationFields(args)
    const note = {
      ...fields,
      content: fields.content!,
      tags: fields.tags ?? []
    }
    const workspaceIds = await resolveOwnedWorkspaceIds(
      ctx,
      ownerId,
      cleanWorkspaceIds(args)
    )
    const referencedAssetIds = mediaAssetIdsFromContent(ctx, note.content)

    await assertOwnedAvailableAssets(ctx, ownerId, referencedAssetIds)

    const now = Date.now()
    const noteId = await ctx.db.insert("inspirations", {
      ownerId,
      type: "note",
      title: note.title,
      content: note.content,
      notes: note.notes,
      tags: note.tags,
      createdAt: now,
      updatedAt: now
    })

    await syncWorkspaceMemberships(ctx, ownerId, noteId, workspaceIds)
    await touchWorkspaces(ctx, workspaceIds)

    return noteId
  }
})

export const update = mutation({
  args: updateArgs,
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const existingNote = await ctx.db.get(args.id)

    if (!existingNote || existingNote.ownerId !== ownerId) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Inspiration is not available."
      })
    }

    if (
      existingNote.type !== "note" &&
      (args.title !== undefined || args.content !== undefined)
    ) {
      throw new ConvexError({
        code: "INVALID_INPUT",
        message: "Only note titles and content can be edited."
      })
    }
    const patch = cleanInspirationFields(args)
    const previousAssetIds =
      args.content === undefined
        ? []
        : mediaAssetIdsFromContent(ctx, existingNote.content)
    const nextAssetIds =
      patch.content === undefined
        ? []
        : mediaAssetIdsFromContent(ctx, patch.content)
    if (patch.content !== undefined)
      await assertOwnedAvailableAssets(ctx, ownerId, nextAssetIds)
    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(args.id, { ...patch, updatedAt: Date.now() })
    }
    if (previousAssetIds.length > 0) {
      await markAssetsForCleanup(
        ctx,
        ownerId,
        previousAssetIds.filter((id) => !nextAssetIds.includes(id))
      )
    }
    if (args.workspaceIds !== undefined) {
      const workspaceIds = await resolveOwnedWorkspaceIds(
        ctx,
        ownerId,
        cleanWorkspaceIds(args)
      )
      const { added, removed } = await syncWorkspaceMemberships(
        ctx,
        ownerId,
        args.id,
        workspaceIds
      )
      await touchWorkspaces(ctx, [...added, ...removed])
    }

    return args.id
  }
})

export const remove = mutation({
  args: { id: v.id("inspirations") },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const existingNote = await ctx.db.get(args.id)

    if (!existingNote || existingNote.ownerId !== ownerId) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Inspiration is not available."
      })
    }

    const assetIds = [
      existingNote.primaryAssetId,
      ...mediaAssetIdsFromContent(ctx, existingNote.content)
    ]

    if (existingNote.pageSnapshotId) {
      const snapshot = await ctx.db.get(existingNote.pageSnapshotId)

      if (snapshot && snapshot.ownerId === ownerId) {
        assetIds.push(snapshot.htmlAssetId, snapshot.previewAssetId)
        await ctx.db.delete(snapshot._id)
      }
    }

    const memberships = await listWorkspaceMembershipsByInspiration(
      ctx,
      ownerId,
      args.id
    )
    for (const membership of memberships) await ctx.db.delete(membership._id)

    await ctx.db.delete(args.id)
    await markAssetsForCleanup(ctx, ownerId, assetIds)
    await touchWorkspaces(
      ctx,
      memberships.map((membership) => membership.workspaceId)
    )

    return args.id
  }
})

export const seedStarterNotes = mutation({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireOwner(ctx)
    const existingInitialization = await ctx.db
      .query("userInitializations")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .first()

    if (existingInitialization?.starterNotesSeededAt) {
      return { created: false, count: 0 }
    }

    const existingNote = await ctx.db
      .query("inspirations")
      .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
      .first()

    const now = Date.now()
    if (!existingNote) {
      for (const [index, note] of starters.entries()) {
        await ctx.db.insert("inspirations", {
          ownerId,
          type: "note",
          title: note.title,
          content: note.content,
          tags: note.tags,
          createdAt: now - index * 60 * 1000,
          updatedAt: now - index * 60 * 1000
        })
      }
    }

    if (existingInitialization) {
      await ctx.db.patch(existingInitialization._id, {
        starterNotesSeededAt: now,
        starterNotesVersion: STARTER_NOTES_VERSION
      })
    } else {
      await ctx.db.insert("userInitializations", {
        ownerId,
        starterNotesSeededAt: now,
        starterNotesVersion: STARTER_NOTES_VERSION
      })
    }

    return { created: !existingNote, count: existingNote ? 0 : starters.length }
  }
})

export const listMine = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const result = await ctx.db
      .query("inspirations")
      .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .paginate(args.paginationOpts)

    return {
      ...result,
      page: await Promise.all(
        result.page.map((item) => hydrateInspiration(ctx, item))
      )
    }
  }
})

export const getMine = query({
  args: {
    id: v.id("inspirations")
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const item = await ctx.db.get(args.id)

    if (!item || item.ownerId !== ownerId) {
      return null
    }

    return await hydrateInspiration(ctx, item)
  }
})
