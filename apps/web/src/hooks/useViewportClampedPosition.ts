import { useLayoutEffect, useState, type RefObject } from "react"

/** Gap kept between a floating layer and the viewport edges. */
const VIEWPORT_MARGIN = 8

export interface ViewportPoint {
  x: number
  y: number
}

// 按实际尺寸将弹层限制在视口内；内容尺寸变化时需更新 measureKey。
export function useViewportClampedPosition<T extends HTMLElement>(
  anchor: ViewportPoint,
  layerRef: RefObject<T | null>,
  measureKey?: unknown
) {
  const [position, setPosition] = useState(anchor)

  useLayoutEffect(() => {
    const layer = layerRef.current

    if (!layer) return

    const { width, height } = layer.getBoundingClientRect()

    setPosition({
      x: Math.max(
        VIEWPORT_MARGIN,
        Math.min(anchor.x, window.innerWidth - width - VIEWPORT_MARGIN)
      ),
      y: Math.max(
        VIEWPORT_MARGIN,
        Math.min(anchor.y, window.innerHeight - height - VIEWPORT_MARGIN)
      )
    })
  }, [anchor.x, anchor.y, layerRef, measureKey])

  return position
}
