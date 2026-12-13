import type { InspirationItem } from "@inspira/contracts"
import { useMemo, useState } from "react"
import { DeleteIcon, FolderAddIcon } from "tdesign-icons-react"

import type { ViewportPoint } from "../../../hooks/useViewportClampedPosition"
import { InspirationList } from "../../inspirations/card/InspirationList"
import { AllTopBar, type AllColumnCount } from "./AllTopBar"
import { useInspirationFeed } from "./useInspirationFeed"

export interface AllFeedProps {
  query: string
  onQueryChange: (query: string) => void
  onEditNote: (note: InspirationItem) => void
  onOpenNote: (note: InspirationItem) => void
  onRequestDeleteNote: (note: InspirationItem) => void
  onRequestWorkspaceChange: (
    note: InspirationItem,
    anchor: ViewportPoint
  ) => void
}

/** 管理首页内容流的查询、筛选、列数和分页。 */
export function AllFeed({
  query,
  onQueryChange,
  onEditNote,
  onOpenNote,
  onRequestDeleteNote,
  onRequestWorkspaceChange
}: AllFeedProps) {
  const { notes, canLoadMore, isLoadingMore, loadMore } = useInspirationFeed()
  const [columnCount, setColumnCount] = useState<AllColumnCount>(4)
  const filteredNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!notes || !normalizedQuery) return notes

    return notes.filter((note) =>
      [note.title ?? "", note.content, note.notes ?? "", ...note.tags]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    )
  }, [notes, query])

  return (
    <>
      <AllTopBar
        query={query}
        columnCount={columnCount}
        onQueryChange={onQueryChange}
        onColumnCountChange={setColumnCount}
      />
      <InspirationList
        notes={filteredNotes}
        allNotes={notes}
        columnCount={columnCount}
        canLoadMore={canLoadMore}
        isLoadingMore={isLoadingMore}
        emptyMessage={
          query.trim()
            ? "当前已加载的内容中没有匹配结果"
            : "还没有记录的灵感，快添加你的第一条灵感吧"
        }
        onEditNote={onEditNote}
        onOpenNote={onOpenNote}
        className="px-5 pb-[60px] sm:px-8 lg:px-10"
        actions={[
          {
            id: "manage-workspaces",
            label: "加入工作区",
            icon: <FolderAddIcon className="size-4" />,
            onSelect: ({ inspiration, anchor }) =>
              onRequestWorkspaceChange(inspiration, anchor)
          },
          {
            id: "delete",
            label: "删除卡片",
            intent: "danger",
            icon: <DeleteIcon className="size-4" />,
            onSelect: ({ inspiration }) => onRequestDeleteNote(inspiration)
          }
        ]}
        onLoadMore={loadMore}
      />
    </>
  )
}
