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

export function AllPage() {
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
