import type { InspirationItem } from "@inspira/contracts"
import { useConvex } from "convex/react"
import { useState } from "react"
import { MessagePlugin } from "tdesign-react"

import { useAsyncAction } from "../../hooks/useAsyncAction"
import type { ViewportPoint } from "../../hooks/useViewportClampedPosition"
import { updateInspiration } from "../inspirations/inspirationService"
import { useWorkspaceOptions } from "./useWorkspaces"

export interface PendingWorkspaceAssignment {
  note: InspirationItem
  /** Viewport coordinates the picker opens at. */
  anchor: ViewportPoint
}

export interface UseWorkspaceAssignmentResult {
  /** Note + anchor of the open picker, or null while it stays closed. */
  pending: PendingWorkspaceAssignment | null
  workspaces: ReturnType<typeof useWorkspaceOptions>
  isSaving: boolean
  requestAssignment: (note: InspirationItem, anchor: ViewportPoint) => void
  closePicker: () => void
  save: (workspaceIds: string[]) => Promise<void>
}

function isSameSelection(current: string[], next: string[]) {
  if (current.length !== next.length) return false

  const currentIds = new Set(current)

  return next.every((workspaceId) => currentIds.has(workspaceId))
}

export function useWorkspaceAssignment(): UseWorkspaceAssignmentResult {
  const [pending, setPending] = useState<PendingWorkspaceAssignment | null>(
    null
  )
  const workspaces = useWorkspaceOptions(pending !== null)
  const client = useConvex()
  const action = useAsyncAction()
  const isSaving = action.isBusy

  function requestAssignment(note: InspirationItem, anchor: ViewportPoint) {
    if (!action.isRunning()) setPending({ note, anchor })
  }
  function closePicker() {
    if (!action.isRunning()) setPending(null)
  }
  async function save(workspaceIds: string[]) {
    if (!pending || action.isRunning()) return
    const { note } = pending
    const currentIds = note.workspaceIds
    // 选择未改变时直接关闭，不提交也不提示更新。
    if (isSameSelection(currentIds, workspaceIds)) {
      setPending(null)
      return
    }

    const result = await action.run("save", () =>
      updateInspiration(client, { id: note.id, workspaceIds })
    )
    if (!result) return
    if (!result.ok) {
      void MessagePlugin.error({
        content: result.message,
        placement: "bottom-right"
      })
      return
    }
    setPending(null)
    void MessagePlugin.success({
      content: "工作区已更新",
      placement: "bottom-right"
    })
  }

  return {
    pending,
    workspaces,
    isSaving,
    requestAssignment,
    closePicker,
    save
  }
}
