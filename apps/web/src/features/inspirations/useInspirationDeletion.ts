import { useConvex } from "convex/react"
import { useState } from "react"
import { MessagePlugin } from "tdesign-react"

import { useAsyncAction } from "../../hooks/useAsyncAction"
import { deleteInspiration } from "./inspirationService"

export function useInspirationDeletion({
  onDeleted
}: { onDeleted?: () => void } = {}) {
  const client = useConvex()
  const action = useAsyncAction()
  const [pendingId, setPendingId] = useState<string | null>(null)
  function requestDelete(id: string) {
    if (!action.isRunning()) setPendingId(id)
  }
  function cancel() {
    if (!action.isRunning()) setPendingId(null)
  }
  async function confirm() {
    if (!pendingId) return
    const result = await action.run("delete", () =>
      deleteInspiration(client, pendingId)
    )
    if (!result) return
    if (!result.ok) {
      void MessagePlugin.error({
        content: result.message,
        placement: "bottom-right"
      })
      return
    }
    setPendingId(null)
    void MessagePlugin.success({
      content: "该灵感已删除",
      placement: "bottom-right"
    })
    onDeleted?.()
  }
  return {
    pendingId,
    isDeleting: action.isBusy,
    isRunning: action.isRunning,
    requestDelete,
    cancel,
    confirm
  }
}
