import type { EChartsOption } from "echarts"
import {
  init,
  use as registerEChartsModules,
  type EChartsType
} from "echarts/core"
import { CanvasRenderer } from "echarts/renderers"
import { useEffect, useRef, useState } from "react"

import type { EChartsTheme } from "../lib/theme/echartsTheme"

// 此处只注册渲染器；具体图表就近注册模块，use 别名避免 lint 误判。
registerEChartsModules([CanvasRenderer])

export interface EChartProps {
  /** Fully built option. The wrapper applies it and never derives data. */
  option: EChartsOption
  /** Theme from buildEChartsTheme. Read through a ref, so it need not be memoized. */
  theme: EChartsTheme
  // ECharts 主题只能在初始化时应用；主题变化需重建实例。
  themeKey: string
  height?: number | string
  className?: string
  ariaLabel?: string
}

const DEFAULT_HEIGHT = 320

export function EChart({
  option,
  theme,
  themeKey,
  height = DEFAULT_HEIGHT,
  className = "",
  ariaLabel
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [chart, setChart] = useState<EChartsType | null>(null)
  const themeRef = useRef(theme)

  useEffect(() => {
    themeRef.current = theme
  })

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

    const instance = init(container, themeRef.current, { renderer: "canvas" })

    setChart(instance)

    return () => {
      setChart(null)
      instance.dispose()
    }
  }, [themeKey])

  useEffect(() => {
    chart?.setOption(option, { notMerge: true })
  }, [chart, option])

  useEffect(() => {
    const container = containerRef.current

    if (!chart || !container) return

    const resizeObserver = new ResizeObserver(() => chart.resize())

    resizeObserver.observe(container)

    return () => resizeObserver.disconnect()
  }, [chart])

  return (
    <div
      ref={containerRef}
      className={`w-full ${className}`}
      style={{ height }}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
    />
  )
}
