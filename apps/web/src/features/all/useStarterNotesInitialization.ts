import { useConvex } from "convex/react"
import { useEffect, useRef, useState } from "react"

import { initializeStarterNotes } from "../inspirations/inspirationService"

/** 触发示例初始化 */
export function useStarterNotesInitialization(enabled: boolean) {
  const client = useConvex()
  const [status, setStatus] = useState<"pending" | "success" | "failed">(
    "pending"
  )
  const requestedRef = useRef(false)

  useEffect(() => {
    if (!enabled || status !== "pending" || requestedRef.current) return

    requestedRef.current = true
    void initializeStarterNotes(client).then((result) =>
      setStatus(result.ok ? "success" : "failed")
    )
  }, [enabled, client, status])

  function retry() {
    if (status !== "failed") return

    requestedRef.current = false
    setStatus("pending")
  }

  return {
    isInitializing: enabled && status === "pending",
    error: status === "failed" ? "示例内容初始化失败，请重试。" : null,
    retry
  }
}
