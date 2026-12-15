import { useConvex } from "convex/react"
import { useEffect, useRef } from "react"

import { initializeStarterNotes } from "../inspirations/inspirationService"

/** 触发示例初始化 */
export function useStarterNotesInitialization() {
  const client = useConvex()
  const requestedRef = useRef(false)

  useEffect(() => {
    if (requestedRef.current) return

    requestedRef.current = true
    void initializeStarterNotes(client).then((result) => {
      if (!result.ok) {
        console.error("示例初始化未完成：", result.message)
      }
    }
    )
  }, [client])
}
