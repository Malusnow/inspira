import type { InsightsSummary } from "@inspira/contracts"
import { useConvexAuth, useQuery } from "convex/react"

import { api } from "../../../../../convex/_generated/api"

// 查询本人统计并传入浏览器时区，使日期边界与用户一致。
export function useInsightsSummary() {
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const summary = useQuery(
    api.insights.summary,
    isAuthenticated ? { timeZone } : "skip"
  ) as InsightsSummary | undefined

  return {
    summary,
    isAuthenticated,
    isLoading: isAuthLoading || (isAuthenticated && summary === undefined)
  }
}
