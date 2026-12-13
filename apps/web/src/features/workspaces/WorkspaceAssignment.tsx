import type { InspirationItem } from "@inspira/contracts"
import { useRef } from "react"
import { FolderAddIcon } from "tdesign-icons-react"

import { useWorkspaceAssignment } from "./useWorkspaceAssignment"
import type { UseWorkspaceAssignmentResult } from "./useWorkspaceAssignment"
import { WorkspacePickerPopover } from "./WorkspacePickerPopover"

/** 归属管理的展示入口：调用方不需要组装选择器的内部 props。 */
export function WorkspaceAssignmentPopover({
  assignment
}: {
  assignment: UseWorkspaceAssignmentResult
}) {
  const { pending, workspaces, isSaving, closePicker, save } = assignment
  if (!pending) return null
  return (
    <WorkspacePickerPopover
      anchor={pending.anchor}
      workspaces={workspaces}
      currentWorkspaceIds={pending.note.workspaceIds}
      isSaving={isSaving}
      onClose={closePicker}
      onSave={(workspaceIds) => void save(workspaceIds)}
    />
  )
}

export function WorkspaceAssignmentButton({ note }: { note: InspirationItem }) {
  const assignment = useWorkspaceAssignment()
  const buttonRef = useRef<HTMLButtonElement>(null)
  function openPicker() {
    const bounds = buttonRef.current?.getBoundingClientRect()
    if (bounds)
      assignment.requestAssignment(note, {
        x: bounds.left,
        y: bounds.bottom + 8
      })
  }
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="加入工作区"
        title="加入工作区"
        disabled={assignment.isSaving}
        onClick={openPicker}
        className="inline-flex min-h-10 items-center gap-2 rounded-full border-0 bg-surface-hover px-4 text-sm font-medium text-ink-muted transition duration-200 hover:-translate-y-0.5 hover:bg-brand-soft hover:text-brand-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:opacity-60 disabled:hover:translate-y-0">
        <FolderAddIcon className="size-4" />
        加入工作区
      </button>
      <WorkspaceAssignmentPopover assignment={assignment} />
    </>
  )
}
