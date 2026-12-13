import type {
  InspirationItem,
  WorkspaceOption,
  WorkspaceSummary
} from "@inspira/contracts"
import { useConvexAuth, usePaginatedQuery, useQuery } from "convex/react"

import { api } from "../../../../../convex/_generated/api"
import { toWorkspaceId } from "../../lib/convexIds"

export const WORKSPACE_ITEM_PAGE_SIZE = 30

export function useWorkspaceOverviewData() {
  const { isAuthenticated, isLoading } = useConvexAuth()
  const workspaces = useQuery(
    api.workspaces.listMine,
    isAuthenticated ? {} : "skip"
  ) as WorkspaceSummary[] | undefined

  if (!isAuthenticated && !isLoading) {
    return [] as WorkspaceSummary[]
  }

  return workspaces
}

export function useWorkspaceOptions(enabled: boolean) {
  const { isAuthenticated } = useConvexAuth()

  return useQuery(
    api.workspaces.listOptions,
    enabled && isAuthenticated ? {} : "skip"
  ) as WorkspaceOption[] | undefined
}

export function useWorkspaceDetailData(workspaceId: string | null) {
  const { isAuthenticated } = useConvexAuth()
  const id = isAuthenticated && workspaceId ? toWorkspaceId(workspaceId) : null
  const metadata = useQuery(api.workspaces.getMetadata, id ? { id } : "skip")
  const { results, status, loadMore } = usePaginatedQuery(
    api.workspaces.listItems,
    id ? { id } : "skip",
    { initialNumItems: WORKSPACE_ITEM_PAGE_SIZE }
  )
  const items = (status === "LoadingFirstPage" ? undefined : results) as
    | InspirationItem[]
    | undefined

  return {
    workspace: metadata ? { ...metadata, items } : undefined,
    canLoadMore: status === "CanLoadMore",
    isLoadingMore: status === "LoadingMore",
    loadMore() {
      loadMore(WORKSPACE_ITEM_PAGE_SIZE)
    }
  }
}
