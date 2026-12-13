import { useEffect, useLayoutEffect, useRef, useState } from "react"

const SNAPSHOT_VIEWPORT_WIDTH = 1440
const SNAPSHOT_VIEWPORT_HEIGHT = 900
const SNAPSHOT_MOUNT_MARGIN = "600px"
const CAN_OBSERVE_VIEWPORT = typeof IntersectionObserver !== "undefined"

export interface PageSnapshotFrameProps {
  title: string
  url?: string
  interactive?: boolean
  className?: string
}

export function PageSnapshotFrame({
  title,
  url,
  interactive = false,
  className
}: PageSnapshotFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  // 详情立即加载，卡片接近视口后再加载。
  const [isSnapshotNearViewport, setSnapshotNearViewport] =
    useState(interactive)

  useEffect(() => {
    if (!url || isSnapshotNearViewport || !CAN_OBSERVE_VIEWPORT) return

    const container = containerRef.current

    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        const shouldLoadSnapshot = entries.some(
          (entry) =>
            entry.isIntersecting ||
            // 零面积容器无法相交，直接加载以免一直等待。
            entry.boundingClientRect.width === 0 ||
            entry.boundingClientRect.height === 0
        )

        if (!shouldLoadSnapshot) return

        observer.disconnect()
        setSnapshotNearViewport(true)
      },
      { rootMargin: SNAPSHOT_MOUNT_MARGIN }
    )

    observer.observe(container)

    return () => observer.disconnect()
  }, [isSnapshotNearViewport, url])

  const shouldRenderSnapshot =
    Boolean(url) && (isSnapshotNearViewport || !CAN_OBSERVE_VIEWPORT)

  useLayoutEffect(() => {
    if (!shouldRenderSnapshot) return

    const observedContainer = containerRef.current

    if (!observedContainer) return

    function updateScale(container: HTMLDivElement) {
      const rect = container.getBoundingClientRect()

      setScale(
        Math.min(
          rect.width / SNAPSHOT_VIEWPORT_WIDTH,
          rect.height / SNAPSHOT_VIEWPORT_HEIGHT
        )
      )
    }

    // 首次绘制前完成缩放，避免闪烁。
    updateScale(observedContainer)

    const resizeObserver = new ResizeObserver(() =>
      updateScale(observedContainer)
    )

    resizeObserver.observe(observedContainer)

    return () => resizeObserver.disconnect()
  }, [shouldRenderSnapshot])

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-lg border border-line bg-white shadow-inner ${className ?? ""}`}>
      {shouldRenderSnapshot ? (
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: SNAPSHOT_VIEWPORT_WIDTH,
            height: SNAPSHOT_VIEWPORT_HEIGHT,
            transform: `translate(-50%, -50%) scale(${scale})`
          }}>
          <iframe
            title={title}
            src={url}
            sandbox=""
            tabIndex={interactive ? 0 : -1}
            scrolling={interactive ? "auto" : "no"}
            className={`size-full border-0 bg-white ${
              interactive ? "" : "pointer-events-none"
            }`}
          />
        </div>
      ) : url ? (
        <div aria-hidden="true" className="size-full bg-surface-hover" />
      ) : (
        <div className="grid size-full place-items-center bg-surface-hover px-4 text-center text-xs text-ink-muted">
          网页快照暂不可用
        </div>
      )}
    </div>
  )
}
