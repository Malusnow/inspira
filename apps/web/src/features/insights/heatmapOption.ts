import {
  INSIGHTS_WEEK_START_DAY,
  type InsightDayCount
} from "@inspira/contracts"
import type { EChartsOption } from "echarts"
import { HeatmapChart } from "echarts/charts"
import {
  CalendarComponent,
  TooltipComponent,
  VisualMapComponent
} from "echarts/components"
import { use as registerEChartsModules } from "echarts/core"

// 就近注册图表模块；use 使用别名，避免被 lint 误判为 React hook。
registerEChartsModules([
  CalendarComponent,
  HeatmapChart,
  TooltipComponent,
  VisualMapComponent
])

// 17px 格位中保留 3px 间距，避免自动宽度拉伸方格。
const CELL_SIZE = 17
const CELL_BORDER = 3
const CELL_RADIUS = 3
const CALENDAR_TOP = 24

// 起始周补齐空日期；ECharts 必须提供 visualMap，但图例由面板绘制。
export function buildHeatmapOption(
  days: readonly InsightDayCount[],
  levels: string[],
  maxCount: number
): EChartsOption {
  const series = padToWeekStart(days)
  const firstDate = series[0]?.date ?? ""
  const lastDate = series[series.length - 1]?.date ?? ""

  return {
    tooltip: {
      trigger: "item",
      // 提示框限制在图表内，避免被滚动容器裁剪。
      confine: true,
      formatter: (params) => {
        // 日历热力图的数据格式固定为 [日期, 数量]。
        const [, count] = (params as unknown as { value: [string, number] })
          .value

        return `${count} 条灵感`
      }
    },
    visualMap: {
      type: "continuous",
      show: false,
      min: 0,
      max: Math.max(maxCount, 1),
      inRange: { color: levels }
    },
    calendar: {
      range: [firstDate, lastDate],
      left: "center",
      top: CALENDAR_TOP,
      cellSize: CELL_SIZE,
      splitLine: { show: false },
      itemStyle: {
        borderRadius: CELL_RADIUS,
        borderWidth: CELL_BORDER,
        borderColor: "transparent",
        color: "transparent"
      },
      dayLabel: { show: false, firstDay: INSIGHTS_WEEK_START_DAY },
      monthLabel: { fontSize: 10, margin: 6 },
      yearLabel: { show: false }
    },
    series: [
      {
        type: "heatmap",
        coordinateSystem: "calendar",
        // Same border as the calendar cells, so filled and empty days match.
        itemStyle: {
          borderRadius: CELL_RADIUS,
          borderWidth: CELL_BORDER,
          borderColor: "transparent"
        },
        emphasis: { disabled: true },
        data: series.map((day) => [day.date, day.count])
      }
    ]
  }
}

/** Backfills the days between the first week's Monday and the window start. */
function padToWeekStart(days: readonly InsightDayCount[]): InsightDayCount[] {
  const first = days[0]

  if (!first) {
    return []
  }

  const padded: InsightDayCount[] = []

  const date = new Date(`${first.date}T00:00:00Z`)
  date.setUTCDate(
    date.getUTCDate() - ((date.getUTCDay() - INSIGHTS_WEEK_START_DAY + 7) % 7)
  )
  for (
    let key = date.toISOString().slice(0, 10);
    key < first.date;
    key = date.toISOString().slice(0, 10)
  ) {
    padded.push({ date: key, count: 0 })
    date.setUTCDate(date.getUTCDate() + 1)
  }

  return [...padded, ...days]
}
