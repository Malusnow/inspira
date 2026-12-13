import type { UpdateWorkspaceInput } from "@inspira/contracts"
import type { ConvexReactClient } from "convex/react"

import { api } from "../../../../../convex/_generated/api"
import { toInspirationId, toWorkspaceId } from "../../lib/convexIds"
import { runService } from "../../lib/serviceResult"

export function createWorkspace(client: ConvexReactClient, name: string) {
  return runService(
    () => client.mutation(api.workspaces.create, { name }),
    "创建失败，请检查名称后重试"
  )
}

export function updateWorkspace(
  client: ConvexReactClient,
  input: UpdateWorkspaceInput
) {
  return runService(
    () =>
      client.mutation(api.workspaces.update, {
        ...input,
        id: toWorkspaceId(input.id)
      }),
    "工作区保存失败，请检查名称后重试"
  )
}

export function removeWorkspace(client: ConvexReactClient, id: string) {
  return runService(
    () => client.mutation(api.workspaces.remove, { id: toWorkspaceId(id) }),
    "删除工作区失败，请稍后再试"
  )
}

export function removeWorkspaceItem(
  client: ConvexReactClient,
  workspaceId: string,
  inspirationId: string
) {
  return runService(
    () =>
      client.mutation(api.workspaces.removeItem, {
        workspaceId: toWorkspaceId(workspaceId),
        inspirationId: toInspirationId(inspirationId)
      }),
    "移除失败，请稍后再试"
  )
}
