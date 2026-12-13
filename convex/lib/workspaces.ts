import { ConvexError } from "convex/values"

import type { Doc, Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import {
  INSPIRATION_WORKSPACE_MAX_COUNT,
  WORKSPACE_NAME_MAX_LENGTH
} from "../../packages/contracts/src/index"

export function cleanWorkspaceName(name: string) {
  const cleaned = name.trim()
  if (!cleaned || cleaned.length > WORKSPACE_NAME_MAX_LENGTH)
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `Workspace name must contain 1 to ${WORKSPACE_NAME_MAX_LENGTH} characters.`
    })
  return cleaned
}

export function cleanWorkspaceIds(input: {
  workspaceIds?: string[]
}): string[] {
  const ids = [...new Set((input.workspaceIds ?? []).filter(Boolean))]
  if (ids.length > INSPIRATION_WORKSPACE_MAX_COUNT)
    throw new ConvexError({
      code: "INVALID_INPUT",
      message: `Use ${INSPIRATION_WORKSPACE_MAX_COUNT} workspaces or fewer.`
    })
  return ids
}

export function workspaceUnavailableError() {
  return new ConvexError({
    code: "WORKSPACE_UNAVAILABLE",
    message: "Workspace is not available."
  })
}

export function workspaceItemUnavailableError() {
  return new ConvexError({
    code: "NOT_FOUND",
    message: "Workspace item is not available."
  })
}

// 确认工作区存在且属于本人；不存在与无权限使用相同错误，避免泄露信息。
export async function resolveOwnedWorkspaceIds(
  ctx: QueryCtx | MutationCtx,
  ownerId: string,
  workspaceIds: string[]
): Promise<Array<Id<"workspaces">>> {
  const resolved: Array<Id<"workspaces">> = []

  for (const workspaceId of workspaceIds) {
    const normalizedId = ctx.db.normalizeId("workspaces", workspaceId)

    if (!normalizedId) {
      throw workspaceUnavailableError()
    }

    const workspace = await ctx.db.get(normalizedId)

    if (!workspace || workspace.ownerId !== ownerId) {
      throw workspaceUnavailableError()
    }

    resolved.push(normalizedId)
  }

  return resolved
}

export type WorkspaceMembership = Doc<"workspaceMemberships">

export async function listWorkspaceMembershipsByInspiration(
  ctx: QueryCtx | MutationCtx,
  ownerId: string,
  inspirationId: Id<"inspirations">
): Promise<Array<WorkspaceMembership>> {
  return await ctx.db
    .query("workspaceMemberships")
    .withIndex("by_owner_inspiration", (q) =>
      q.eq("ownerId", ownerId).eq("inspirationId", inspirationId)
    )
    .take(64)
}

// 按完整目标集合增删归属，返回发生变化的工作区 ID。
export async function syncWorkspaceMemberships(
  ctx: MutationCtx,
  ownerId: string,
  inspirationId: Id<"inspirations">,
  workspaceIds: Array<Id<"workspaces">>
): Promise<{
  added: Array<Id<"workspaces">>
  removed: Array<Id<"workspaces">>
}> {
  const existing = await listWorkspaceMembershipsByInspiration(
    ctx,
    ownerId,
    inspirationId
  )
  const desired = new Set<string>(workspaceIds)
  const existingIds = new Set<string>(
    existing.map((membership) => membership.workspaceId)
  )
  const now = Date.now()
  const added: Array<Id<"workspaces">> = []
  const removed: Array<Id<"workspaces">> = []

  for (const workspaceId of workspaceIds) {
    if (existingIds.has(workspaceId)) {
      continue
    }

    await ctx.db.insert("workspaceMemberships", {
      ownerId,
      inspirationId,
      workspaceId,
      createdAt: now,
      updatedAt: now
    })
    added.push(workspaceId)
  }

  for (const membership of existing) {
    if (desired.has(membership.workspaceId)) {
      continue
    }

    await ctx.db.delete(membership._id)
    removed.push(membership.workspaceId)
  }

  return { added, removed }
}

export async function touchWorkspaces(
  ctx: MutationCtx,
  workspaceIds: Id<"workspaces">[]
) {
  const now = Date.now()
  for (const workspaceId of new Set(workspaceIds)) {
    await ctx.db.patch(workspaceId, { updatedAt: now })
  }
}
