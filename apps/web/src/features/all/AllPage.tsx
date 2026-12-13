import { useConvexAuth } from "convex/react"
import { useState } from "react"
import { useOutletContext } from "react-router-dom"

import type { AppShellOutletContext } from "../../app/AppShell"
import { ConfirmDialog } from "../../components/ConfirmDialog"
import { ErrorBoundary } from "../../components/ErrorBoundary"
import { InspirationDetail } from "../inspirations/detail/InspirationDetail"
import { useInspirationDeletion } from "../inspirations/useInspirationDeletion"
import { useWorkspaceAssignment } from "../workspaces/useWorkspaceAssignment"
import {
  WorkspaceAssignmentButton,
  WorkspaceAssignmentPopover
} from "../workspaces/WorkspaceAssignment"
import { AllFeed } from "./feed/AllFeed"
import { useStarterNotesInitialization } from "./useStarterNotesInitialization"

export function AllPage() {
  const { isAuthenticated } = useConvexAuth()
  const {
    isInitializing,
    error: initializationError,
    retry: retryInitialization
  } = useStarterNotesInitialization(isAuthenticated)
  const { openNoteOverlay, query, setQuery } =
    useOutletContext<AppShellOutletContext>()
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const {
    pendingId,
    isDeleting,
    requestDelete,
    cancel: cancelDelete,
    confirm: confirmDelete
  } = useInspirationDeletion()
  const assignment = useWorkspaceAssignment()

  return (
    <>
      <section className="mx-auto w-full max-w-[1800px]">
        {isInitializing ? (
          <p role="status" className="px-5 pt-4 text-sm text-ink-muted">
            正在准备示例内容…
          </p>
        ) : initializationError ? (
          <div
            role="alert"
            className="flex items-center gap-3 px-5 pt-4 text-sm">
            <p className="text-danger">{initializationError}</p>
            <button
              type="button"
              onClick={retryInitialization}
              className="rounded-md border border-line bg-surface px-3 py-1 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              重试
            </button>
          </div>
        ) : null}
        <ErrorBoundary title="无法加载灵感列表">
          <AllFeed
            query={query}
            onQueryChange={setQuery}
            onEditNote={openNoteOverlay}
            onOpenNote={(note) => setSelectedNoteId(note.id)}
            onRequestDeleteNote={(note) => requestDelete(note.id)}
            onRequestWorkspaceChange={assignment.requestAssignment}
          />
        </ErrorBoundary>
      </section>
      {selectedNoteId ? (
        <InspirationDetail
          key={selectedNoteId}
          inspirationId={selectedNoteId}
          onClose={() => setSelectedNoteId(null)}
          renderWorkspaceAction={(note) => (
            <WorkspaceAssignmentButton note={note} />
          )}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingId !== null}
        isLoading={isDeleting}
        title="删除这张卡片？"
        description="删除后不可恢复"
        confirmText="删除"
        cancelText="取消"
        intent="danger"
        onCancel={cancelDelete}
        onConfirm={() => void confirmDelete()}
      />

      <WorkspaceAssignmentPopover assignment={assignment} />
    </>
  )
}
