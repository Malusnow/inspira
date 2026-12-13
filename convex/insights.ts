import { v } from "convex/values"

import { query } from "./_generated/server"
import { requireOwner } from "./lib/auth"
import { buildInsightsSummary } from "./lib/insights"

export const summary = query({
  args: {
    timeZone: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const ownerId = await requireOwner(ctx)
    const rows = await ctx.db
      .query("inspirations")
      .withIndex("by_owner_createdAt", (q) => q.eq("ownerId", ownerId))
      .collect()

    return buildInsightsSummary(
      rows.map((row) => ({
        createdAt: row.createdAt,
        type: row.type,
        tags: row.tags
      })),
      Date.now(),
      args.timeZone
    )
  }
})
