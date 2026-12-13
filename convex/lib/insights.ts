import type { InspirationType } from "../../packages/contracts/src/index"
import {
  INSIGHTS_ACTIVE_WINDOW_DAYS,
  INSIGHTS_HEATMAP_WINDOW_MONTHS,
  INSIGHTS_TOP_TAG_LIMIT,
  INSIGHTS_TYPE_ORDER,
  INSIGHTS_WEEK_START_DAY,
  type InsightsSummary
} from "../../packages/contracts/src/index"

const MS_PER_DAY = 24 * 60 * 60 * 1000
const dateKeyFormatters = new Map<string, Intl.DateTimeFormat>()

function getDateKeyFormatter(timeZone: string) {
  const cached = dateKeyFormatters.get(timeZone)

  if (cached) {
    return cached
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  })

  dateKeyFormatters.set(timeZone, formatter)

  return formatter
}

export function normalizeInsightsTimeZone(timeZone?: string) {
  const candidate = timeZone?.trim()

  if (!candidate) {
    return "UTC"
  }

  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: candidate })

    return candidate
  } catch {
    return "UTC"
  }
}

export function getInsightsDateKey(timestamp: number, timeZone: string) {
  const parts = getDateKeyFormatter(timeZone).formatToParts(timestamp)
  let year = ""
  let month = ""
  let day = ""

  for (const part of parts) {
    if (part.type === "year") {
      year = part.value
    } else if (part.type === "month") {
      month = part.value
    } else if (part.type === "day") {
      day = part.value
    }
  }

  return `${year}-${month}-${day}`
}

export function shiftInsightsDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-")
  const shifted =
    Date.UTC(Number(year), Number(month) - 1, Number(day)) + days * MS_PER_DAY

  return new Date(shifted).toISOString().slice(0, 10)
}

export function getInsightsWeekStartDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split("-")
  const weekday = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day))
  ).getUTCDay()
  const offset = (weekday - INSIGHTS_WEEK_START_DAY + 7) % 7

  return shiftInsightsDateKey(dateKey, -offset)
}

export function buildInsightsDateKeyRange(
  startDateKey: string,
  endDateKey: string
) {
  const dateKeys: string[] = []

  for (
    let dateKey = startDateKey;
    dateKey <= endDateKey;
    dateKey = shiftInsightsDateKey(dateKey, 1)
  ) {
    dateKeys.push(dateKey)
  }

  return dateKeys
}

export interface InsightSourceItem {
  createdAt: number
  type: InspirationType
  tags: string[]
}

function getMonthKey(dateKey: string) {
  return dateKey.slice(0, 7)
}

function shiftMonthKey(monthKey: string, months: number) {
  const year = Number(monthKey.slice(0, 4))
  const month = Number(monthKey.slice(5, 7))
  const totalMonths = year * 12 + (month - 1) + months
  const shiftedYear = Math.floor(totalMonths / 12)
  const shiftedMonth = (totalMonths % 12) + 1

  return `${String(shiftedYear).padStart(4, "0")}-${String(shiftedMonth).padStart(2, "0")}`
}

export function getInsightsMonthWindowStartDateKey(
  todayKey: string,
  months: number
) {
  const startMonthKey = shiftMonthKey(getMonthKey(todayKey), -(months - 1))

  return `${startMonthKey}-01`
}

// 统计当前未删除内容；日、周、月边界使用用户时区。
export function buildInsightsSummary(
  items: readonly InsightSourceItem[],
  now: number,
  timeZone?: string
): InsightsSummary {
  const resolvedTimeZone = normalizeInsightsTimeZone(timeZone)
  const todayKey = getInsightsDateKey(now, resolvedTimeZone)
  const weekStartKey = getInsightsWeekStartDateKey(todayKey)
  const previousWeekStartKey = shiftInsightsDateKey(weekStartKey, -7)
  const currentMonthKey = getMonthKey(todayKey)
  const previousMonthKey = shiftMonthKey(currentMonthKey, -1)
  const heatmapDateKeys = buildInsightsDateKeyRange(
    getInsightsMonthWindowStartDateKey(
      todayKey,
      INSIGHTS_HEATMAP_WINDOW_MONTHS
    ),
    todayKey
  )
  const activeWindowStartKey =
    heatmapDateKeys[heatmapDateKeys.length - INSIGHTS_ACTIVE_WINDOW_DAYS] ??
    heatmapDateKeys[0] ??
    todayKey
  const dailyCounts = new Map<string, number>()
  const typeCounts = new Map<InspirationType, number>()
  const tagCounts = new Map<string, number>()

  for (const dateKey of heatmapDateKeys) {
    dailyCounts.set(dateKey, 0)
  }

  for (const type of INSIGHTS_TYPE_ORDER) {
    typeCounts.set(type, 0)
  }

  let createdThisMonth = 0
  let createdLastMonth = 0
  let createdThisWeek = 0
  let createdLastWeek = 0

  for (const item of items) {
    typeCounts.set(item.type, (typeCounts.get(item.type) ?? 0) + 1)

    const itemDateKey = getInsightsDateKey(item.createdAt, resolvedTimeZone)
    const itemMonthKey = getMonthKey(itemDateKey)

    if (itemMonthKey === currentMonthKey) {
      createdThisMonth += 1
    } else if (itemMonthKey === previousMonthKey) {
      createdLastMonth += 1
    }

    if (itemDateKey >= weekStartKey) {
      createdThisWeek += 1
    } else if (itemDateKey >= previousWeekStartKey) {
      createdLastWeek += 1
    }

    if (dailyCounts.has(itemDateKey)) {
      dailyCounts.set(itemDateKey, (dailyCounts.get(itemDateKey) ?? 0) + 1)
    }

    // 同一内容的重复标签只计一次。
    for (const tag of new Set(item.tags)) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }

  let activeDayCount = 0

  for (const dateKey of heatmapDateKeys) {
    if (dateKey < activeWindowStartKey) {
      continue
    }

    if ((dailyCounts.get(dateKey) ?? 0) > 0) {
      activeDayCount += 1
    }
  }

  return {
    totalCount: items.length,
    createdThisMonth,
    createdLastMonth,
    createdThisWeek,
    createdLastWeek,
    activeDayCount,
    dailyCounts: heatmapDateKeys.map((date) => ({
      date,
      count: dailyCounts.get(date) ?? 0
    })),
    typeCounts: INSIGHTS_TYPE_ORDER.map((type) => ({
      type,
      count: typeCounts.get(type) ?? 0
    })),
    topTags: Array.from(tagCounts, ([tag, count]) => ({ tag, count }))
      .sort(
        (left, right) =>
          right.count - left.count || left.tag.localeCompare(right.tag)
      )
      .slice(0, INSIGHTS_TOP_TAG_LIMIT)
  }
}
