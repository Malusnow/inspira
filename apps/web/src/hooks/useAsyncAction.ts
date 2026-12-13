import { useCallback, useRef, useState } from "react"

// ref 立即防重入，state 驱动渲染；重复调用跳过，异常交给业务服务处理。
export function useAsyncAction<Action extends string = string>() {
  const [pendingAction, setPendingAction] = useState<Action | null>(null)
  const runningRef = useRef(false)
  const isRunning = useCallback(() => runningRef.current, [])
  const run = useCallback(
    async <T>(
      action: Action,
      operation: () => Promise<T>
    ): Promise<T | undefined> => {
      if (runningRef.current) return undefined
      runningRef.current = true
      setPendingAction(action)
      try {
        return await operation()
      } finally {
        runningRef.current = false
        setPendingAction(null)
      }
    },
    []
  )
  return { pendingAction, isBusy: pendingAction !== null, isRunning, run }
}
