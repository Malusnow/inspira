import {
  NOTE_NOTES_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
  type InspirationItem
} from "@inspira/contracts"
import type { ReactNode } from "react"
import { DeleteIcon } from "tdesign-icons-react"

import { ConfirmDialog } from "../../../components/ConfirmDialog"
import { formatDetailTimestamp } from "../formatTime"
import { useInspirationDeletion } from "../useInspirationDeletion"
import { InspirationTags } from "./InspirationTags"
import { useInspirationDetails } from "./useInspirationDetails"

export interface InspirationDetailsPanelProps {
  note: InspirationItem
  onDeleted: () => void
  workspaceAction?: ReactNode
}

export function InspirationDetailsPanel({
  note,
  onDeleted,
  workspaceAction
}: InspirationDetailsPanelProps) {
  const {
    title,
    notes,
    tags,
    tagInput,
    isTitleEditable,
    canAddTag,
    isSaving,
    saveError,
    changeTitle,
    changeNotes,
    changeTagInput,
    addTag,
    removeTag,
    save
  } = useInspirationDetails(note)
  const {
    pendingId,
    isDeleting,
    requestDelete,
    cancel: cancelDelete,
    confirm: confirmDelete
  } = useInspirationDeletion({ onDeleted })

  return (
    <aside className="flex min-h-105 flex-col border-t border-line bg-surface px-6 py-8 lg:border-l lg:border-t-0">
      <label className="sr-only" htmlFor="note-detail-title">
        Title
      </label>
      <textarea
        id="note-detail-title"
        value={title}
        maxLength={NOTE_TITLE_MAX_LENGTH}
        rows={2}
        placeholder="Title"
        readOnly={!isTitleEditable}
        disabled={isSaving}
        onChange={(event) => changeTitle(event.target.value)}
        onBlur={() => void save()}
        className="min-h-20 resize-none rounded-md border-0 bg-transparent p-0 text-3xl font-light leading-tight text-ink-strong outline-none placeholder:text-ink-muted/60 read-only:cursor-default focus-visible:ring-0"
      />
      <p className="text-sm text-ink-muted">
        {formatDetailTimestamp(note.createdAt)}
      </p>

      {note.sourceUrl ? (
        <a
          href={note.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex w-fit rounded-full bg-brand-soft px-3 py-1.5 text-sm font-medium text-brand-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          打开原网页
        </a>
      ) : null}

      <InspirationTags
        canAddTag={canAddTag}
        isSaving={isSaving}
        tagInput={tagInput}
        tags={tags}
        onAddTag={addTag}
        onRemoveTag={removeTag}
        onTagInputChange={changeTagInput}
      />

      <section className="mt-8">
        <label
          htmlFor="note-detail-content"
          className="text-xs font-semibold uppercase tracking-normal text-ink-muted">
          NOTES
        </label>
        <textarea
          id="note-detail-content"
          disabled={isSaving}
          value={notes}
          maxLength={NOTE_NOTES_MAX_LENGTH}
          placeholder="Type here to add a note..."
          onChange={(event) => changeNotes(event.target.value)}
          onBlur={() => void save()}
          className="mt-3 min-h-32 w-full resize-y rounded-md border border-line bg-canvas px-4 py-3 text-sm leading-6 text-ink-strong outline-none placeholder:text-ink-muted"
        />
      </section>

      {isSaving ? (
        <p role="status" className="mt-4 text-sm text-ink-muted">
          正在保存…
        </p>
      ) : saveError ? (
        <div role="alert" className="mt-4 text-sm text-danger">
          <p>{saveError}</p>
          <button
            type="button"
            onClick={() => void save()}
            className="mt-2 rounded-md border border-line px-3 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            重试
          </button>
        </div>
      ) : null}

      <div className="mt-12 flex items-center justify-end gap-3">
        {workspaceAction}
        <button
          type="button"
          aria-label="Delete card"
          title="Delete card"
          disabled={isDeleting}
          onClick={() => requestDelete(note.id)}
          className="grid size-10 place-items-center rounded-full border-0 bg-surface-hover text-lg text-ink-muted transition duration-200 hover:-translate-y-0.5 hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:opacity-60 disabled:hover:translate-y-0">
          <DeleteIcon />
        </button>
      </div>

      <ConfirmDialog
        visible={pendingId !== null}
        isLoading={isDeleting}
        title="删除这条灵感？"
        description="删除后不可恢复"
        confirmText="删除"
        cancelText="取消"
        intent="danger"
        onCancel={cancelDelete}
        onConfirm={() => void confirmDelete()}
      />
    </aside>
  )
}
