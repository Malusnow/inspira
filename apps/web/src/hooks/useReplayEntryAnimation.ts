import { useLayoutEffect, type RefObject } from "react"

// stateKey 变化时重播动画，保留子组件、快照和滚动状态。
export function useReplayEntryAnimation(
  elementRef: RefObject<HTMLElement | null>,
  animationClassName: string,
  stateKey: string
) {
  useLayoutEffect(() => {
    const node = elementRef.current

    if (!node) return

    node.classList.remove(animationClassName)
    // Reading a layout property flushes the class removal; without it the
    // browser coalesces remove + add into "no change" and nothing restarts.
    void node.offsetWidth
    node.classList.add(animationClassName)
  }, [animationClassName, elementRef, stateKey])
}
