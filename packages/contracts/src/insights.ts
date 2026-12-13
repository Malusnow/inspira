import type { InspirationType } from "./content"

export const INSIGHTS_TYPE_ORDER: readonly InspirationType[] = [
  "page",
  "image",
  "quote",
  "note",
  "video"
]

export const INSIGHTS_HEATMAP_WINDOW_MONTHS = 12
export const INSIGHTS_ACTIVE_WINDOW_DAYS = 30
export const INSIGHTS_TOP_TAG_LIMIT = 5
export const INSIGHTS_WEEK_START_DAY = 1

export interface InsightDayCount {
  date: string
  count: number
}

export interface InsightTypeCount {
  type: InspirationType
  count: number
}

export interface InsightTagCount {
  tag: string
  count: number
}

export interface InsightsSummary {
  totalCount: number
  createdThisMonth: number
  createdLastMonth: number
  createdThisWeek: number
  createdLastWeek: number
  activeDayCount: number
  dailyCounts: InsightDayCount[]
  typeCounts: InsightTypeCount[]
  topTags: InsightTagCount[]
}
