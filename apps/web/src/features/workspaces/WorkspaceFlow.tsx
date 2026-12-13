import type { InspirationItem } from "@inspira/contracts"
import { ArrowLeftIcon, DeleteIcon, RollbackIcon } from "tdesign-icons-react"

import { InspirationList } from "../inspirations/card/InspirationList"

/** Workspace detail keeps a single four-column layout (no view switching). */
const WORKSPACE_COLUMN_COUNT = 4 as const

export interface WorkspaceFlowProps {
  workspace:
    | {
        id: string
        name: string
        items: InspirationItem[] | undefined
        createdAt: number
        updatedAt: number
      }
    | undefined
  canLoadMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
  onBack: () => void
  onOpenNote: (note: InspirationItem) => void
  onEditNote: (note: InspirationItem) => void
  onRequestRemoveItem: (note: InspirationItem) => void
  onRequestDeleteItem: (note: InspirationItem) => void
}

export function WorkspaceFlow({
  workspace,
  onBack,
  onOpenNote,
  onEditNote,
  onRequestRemoveItem,
  onRequestDeleteItem,
  canLoadMore,
  isLoadingMore,
  onLoadMore
}: WorkspaceFlowProps) {
  return (
    // 与总览标题对齐，切换时保持页面位置。
    <div className="min-h-[calc(100svh-8rem)]">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="返回工作区"
          onClick={onBack}
          className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition hover:-translate-x-0.5 hover:bg-surface-hover hover:text-ink-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
          <ArrowLeftIcon className="size-4" />
        </button>
        <h1 className="min-w-0 truncate font-serif text-[24px] font-normal italic leading-tight tracking-normal text-ink-strong sm:text-[28px]">
          {workspace?.name ?? ""}
        </h1>
      </div>
      <div className="mt-5 h-px w-full bg-line" />

      <InspirationList
        notes={workspace?.items}
        columnCount={WORKSPACE_COLUMN_COUNT}
        canLoadMore={canLoadMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        className="mt-8 pb-[60px]"
        emptyMessage="这个工作区还没有灵感，去 All 里把灵感放进来吧"
        onOpenNote={onOpenNote}
        onEditNote={onEditNote}
        actions={[
          {
            id: "remove",
            label: "从工作区移除",
            icon: <RollbackIcon className="size-4" />,
            onSelect: ({ inspiration }) => onRequestRemoveItem(inspiration)
          },
          {
            id: "delete",
            label: "删除卡片",
            intent: "danger",
            icon: <DeleteIcon className="size-4" />,
            onSelect: ({ inspiration }) => onRequestDeleteItem(inspiration)
          }
        ]}
      />
    </div>
  )
}
