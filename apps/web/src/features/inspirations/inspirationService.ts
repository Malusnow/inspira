import type { UpdateInspirationInput } from "@inspira/contracts"
import type { ConvexReactClient } from "convex/react"

import { api } from "../../../../../convex/_generated/api"
import { toInspirationId } from "../../lib/convexIds"
import { runService } from "../../lib/serviceResult"

export function updateInspiration(
  client: ConvexReactClient,
  input: UpdateInspirationInput
) {
  return runService(
    () =>
      client.mutation(api.inspirations.update, {
        ...input,
        id: toInspirationId(input.id)
      }),
    "保存失败，修改已保留，请重试。"
  )
}

export function deleteInspiration(client: ConvexReactClient, id: string) {
  return runService(
    () => client.mutation(api.inspirations.remove, { id: toInspirationId(id) }),
    "删除失败，请稍后再试。"
  )
}

export function initializeStarterNotes(client: ConvexReactClient) {
  return runService(
    () => client.mutation(api.inspirations.seedStarterNotes, {}),
    "示例内容初始化失败，请重试。"
  )
}
