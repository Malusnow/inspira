import { useEffect, useRef, type RefObject } from "react"

export interface UseDismissOnOutsidePointerOptions {
  enabled: boolean
  /** Portaled layers; a layer is never nested inside the other ones. */
  layers: Array<RefObject<HTMLElement | null>>
  onDismiss: () => void
  // 先处理 Escape，避免外层 Drawer 抢先关闭。
  captureEscape?: boolean
}

// 点击外部或按 Escape 关闭；通过 ref 读取最新回调，避免反复绑定监听。
export function useDismissOnOutsidePointer({
  enabled,
  layers,
  onDismiss,
  captureEscape = false
}: UseDismissOnOutsidePointerOptions) {
  const layersRef = useRef(layers)
  const dismissRef = useRef(onDismiss)

  useEffect(() => {
    layersRef.current = layers
    dismissRef.current = onDismiss
  })

  useEffect(() => {
    if (!enabled) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node

      if (layersRef.current.some((layer) => layer.current?.contains(target))) {
        return
      }

      dismissRef.current()
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return

      if (captureEscape) event.stopPropagation()

      dismissRef.current()
    }

    window.addEventListener("pointerdown", handlePointerDown)
    window.addEventListener("keydown", handleKeyDown, captureEscape)

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown)
      window.removeEventListener("keydown", handleKeyDown, captureEscape)
    }
  }, [captureEscape, enabled])
}
