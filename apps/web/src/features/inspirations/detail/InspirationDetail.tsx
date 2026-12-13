import type { InspirationItem } from "@inspira/contracts"
import { useConvexAuth, useQuery } from "convex/react"
import type { ReactNode } from "react"
import { CloseIcon } from "tdesign-icons-react"
import { Drawer } from "tdesign-react"

import { api } from "../../../../../../convex/_generated/api"
import { ErrorBoundary } from "../../../components/ErrorBoundary"
import { toInspirationId } from "../../../lib/convexIds"
import { InspirationBody } from "./InspirationBody"
import { InspirationDetailsPanel } from "./InspirationDetailsPanel"

export interface InspirationDetailProps {
  inspirationId: string
  onClose: () => void
  renderWorkspaceAction?: (inspiration: InspirationItem) => ReactNode
}

export function InspirationDetail({
  inspirationId,
  onClose,
  renderWorkspaceAction
}: InspirationDetailProps) {
  return (
    <ErrorBoundary
      key={inspirationId}
      title="无法加载灵感详情"
      onClose={onClose}>
      <InspirationDetailContent
        inspirationId={inspirationId}
        onClose={onClose}
        renderWorkspaceAction={renderWorkspaceAction}
      />
    </ErrorBoundary>
  )
}

function InspirationDetailContent({
  inspirationId,
  onClose,
  renderWorkspaceAction
}: InspirationDetailProps) {
  const { isAuthenticated } = useConvexAuth()
  const note = useQuery(
    api.inspirations.getMine,
    isAuthenticated ? { id: toInspirationId(inspirationId) } : "skip"
  )

  return (
    <Drawer
      visible
      header={false}
      footer={false}
      size={note?.type === "page" ? "min(1500px, 100vw)" : "min(1040px, 100vw)"}
      className={`note-detail-drawer ${
        note?.type === "page" ? "note-detail-drawer--page" : ""
      }`}
      closeBtn={
        <button
          type="button"
          aria-label="Close detail"
          className="grid size-10 place-items-center rounded-full border-0 bg-transparent text-2xl text-ink-muted transition hover:bg-ink/10 hover:text-ink-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          onClick={onClose}>
          <CloseIcon className="size-5" />
        </button>
      }
      closeOnEscKeydown
      destroyOnClose
      onClose={onClose}>
      {note ? (
        <div
          key={note.id}
          className={`grid h-full min-h-svh gap-0 text-start ${
            note.type === "page"
              ? "lg:grid-cols-[minmax(0,1fr)_340px]"
              : "lg:grid-cols-[minmax(0,1fr)_320px]"
          }`}>
          <article
            className={`flex min-h-[420px] items-start justify-center bg-canvas ${
              note.type === "page"
                ? "overflow-hidden px-3 py-16 sm:px-5 lg:px-8"
                : "overflow-y-auto px-6 py-20 sm:px-10 lg:px-14"
            }`}>
            <InspirationBody note={note} />
          </article>
          <InspirationDetailsPanel
            note={note}
            onDeleted={onClose}
            workspaceAction={renderWorkspaceAction?.(note)}
          />
        </div>
      ) : note === undefined ? (
        <p role="status" className="p-8 text-sm text-ink-muted">
          正在加载灵感…
        </p>
      ) : (
        <p role="status" className="p-8 text-sm text-ink-muted">
          这条灵感已删除或不可访问。
        </p>
      )}
    </Drawer>
  )
}
