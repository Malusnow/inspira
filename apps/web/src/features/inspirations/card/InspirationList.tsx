import type { InspirationItem } from "@inspira/contracts"
import { useEffect, useMemo, useRef, useState } from "react"

import {
  ContextMenu,
  type ContextMenuItem
} from "../../../components/ContextMenu"
import { useResponsiveColumnCount } from "../../../hooks/useResponsiveColumnCount"
import type { ViewportPoint } from "../../../hooks/useViewportClampedPosition"
import {
  columnClasses,
  type ResponsiveColumnCount
} from "../../../lib/layout/columns"
import {
  distributeIntoMasonryColumns,
  MASONRY_GAP_CLASS
} from "../../../lib/layout/masonry"
import { estimateCardHeight } from "./estimateCardHeight"
import { InspirationCard } from "./InspirationCard"

const FRESH_NOTE_DURATION_MS = 900

export type InspirationAction = Omit<ContextMenuItem, "onSelect"> & {
  onSelect: (context: {
    inspiration: InspirationItem
    anchor: ViewportPoint
  }) => void
}

export interface InspirationListProps {
  notes: InspirationItem[] | undefined
  /** Unfiltered realtime source; omit when entry animations are not needed. */
  allNotes?: InspirationItem[]
  columnCount: ResponsiveColumnCount
  actions: InspirationAction[]
  className?: string
  canLoadMore: boolean
  isLoadingMore: boolean
  emptyMessage: string
  onLoadMore: () => void
  onEditNote: (note: InspirationItem) => void
  onOpenNote: (note: InspirationItem) => void
}

export function InspirationList({
  notes,
  allNotes,
  columnCount,
  actions,
  className,
  canLoadMore,
  isLoadingMore,
  emptyMessage,
  onLoadMore,
  onEditNote,
  onOpenNote
}: InspirationListProps) {
  const previousNoteIds = useRef<Set<string> | undefined>(undefined)
  const menuPositionRef = useRef<ViewportPoint>({ x: 0, y: 0 })
  const [freshNoteIds, setFreshNoteIds] = useState<Set<string>>(() => new Set())
  const effectiveColumnCount = useResponsiveColumnCount(columnCount)
  const columns = useMemo(
    () =>
      distributeIntoMasonryColumns(
        notes ?? [],
        effectiveColumnCount,
        estimateCardHeight
      ),
    [notes, effectiveColumnCount]
  )
  useEffect(() => {
    if (!allNotes) return

    const previousIds = previousNoteIds.current
    const nextIds = new Set(allNotes.map((note) => note.id))

    previousNoteIds.current = nextIds

    if (!previousIds) return

    const firstExistingIndex = allNotes.findIndex((note) =>
      previousIds.has(note.id)
    )
    const newIds =
      firstExistingIndex > 0
        ? allNotes
            .slice(0, firstExistingIndex)
            .map((note) => note.id)
            .filter((noteId) => !previousIds.has(noteId))
        : []

    if (newIds.length === 0) return

    setFreshNoteIds((currentIds) => {
      const nextFreshIds = new Set(currentIds)
      newIds.forEach((noteId) => nextFreshIds.add(noteId))
      return nextFreshIds
    })

    function dropFreshIds() {
      setFreshNoteIds((currentIds) => {
        if (!newIds.some((noteId) => currentIds.has(noteId))) return currentIds

        const nextFreshIds = new Set(currentIds)
        newIds.forEach((noteId) => nextFreshIds.delete(noteId))
        return nextFreshIds
      })
    }

    const timeoutId = window.setTimeout(dropFreshIds, FRESH_NOTE_DURATION_MS)

    // 查询更新也会触发清理，需同时移除动画标记，避免其残留。
    return () => {
      window.clearTimeout(timeoutId)
      dropFreshIds()
    }
  }, [allNotes])

  if (notes === undefined)
    return (
      <div role="status" aria-label="正在加载灵感" className="min-h-[320px]" />
    )

  return (
    <>
      {notes.length === 0 ? (
        <div className="flex min-h-[320px] items-center justify-center p-6 text-center">
          <p className="select-none text-sm text-ink-muted/60">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <div
          className={`grid items-start ${MASONRY_GAP_CLASS} ${columnClasses[effectiveColumnCount]} ${className ?? ""}`}>
          {columns.map((column, index) => (
            <div
              key={index}
              className={`flex min-w-0 flex-col ${MASONRY_GAP_CLASS}`}>
              {column.items.map((note) => (
                <ContextMenu
                  key={note.id}
                  label="卡片操作"
                  onOpen={(anchor) => {
                    menuPositionRef.current = anchor
                  }}
                  items={actions.map((action) => ({
                    ...action,
                    onSelect: () =>
                      action.onSelect({
                        inspiration: note,
                        anchor: menuPositionRef.current
                      })
                  }))}>
                  <InspirationCard
                    note={note}
                    isFresh={freshNoteIds.has(note.id)}
                    onEdit={onEditNote}
                    onOpen={onOpenNote}
                  />
                </ContextMenu>
              ))}
            </div>
          ))}
        </div>
      )}
      {canLoadMore || isLoadingMore ? (
        <div className="flex justify-center px-5 pb-16 pt-4">
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            className="min-h-10 rounded-full border border-line bg-surface px-5 text-sm font-medium text-ink-muted transition hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-wait disabled:opacity-60">
            {isLoadingMore ? "加载中…" : "加载更多"}
          </button>
        </div>
      ) : null}
    </>
  )
}
