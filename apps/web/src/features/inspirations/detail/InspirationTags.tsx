import { NOTE_TAG_MAX_LENGTH } from "@inspira/contracts"
import { useState } from "react"
import { Tag } from "tdesign-react"

export interface InspirationTagsProps {
  canAddTag: boolean
  isSaving: boolean
  tagInput: string
  tags: string[]
  onAddTag: () => void
  onRemoveTag: (tag: string) => void
  onTagInputChange: (value: string) => void
}

export function InspirationTags({
  canAddTag,
  isSaving,
  tagInput,
  tags,
  onAddTag,
  onRemoveTag,
  onTagInputChange
}: InspirationTagsProps) {
  const [isTagInputOpen, setTagInputOpen] = useState(false)
  return (
    <section className="mt-8">
      <h4 className="text-xs font-semibold uppercase tracking-normal text-ink-muted">
        TAGS
      </h4>

      {isTagInputOpen ? (
        <div className="mt-3 flex overflow-hidden rounded-md bg-canvas shadow-[0_16px_38px_rgb(37_43_53/0.12)]">
          <input
            disabled={isSaving}
            value={tagInput}
            maxLength={NOTE_TAG_MAX_LENGTH}
            aria-label="Add tag"
            autoFocus
            onChange={(event) => onTagInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                onAddTag()
              }
            }}
            className="min-h-12 min-w-0 flex-1 border-0 bg-surface px-4 text-sm text-ink-strong outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
          />
          <button
            type="button"
            disabled={!canAddTag}
            onClick={onAddTag}
            aria-label="Add tag"
            className="grid min-h-12 w-14 place-items-center border-0 bg-brand text-3xl font-light leading-none text-white transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand disabled:cursor-default disabled:bg-line disabled:text-ink-muted">
            +
          </button>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setTagInputOpen((open) => !open)}
          className="min-h-10 rounded-full border-0 bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          + Add tag
        </button>
        {tags.map((tag) => (
          <div
            key={tag}
            className="flex min-h-10 items-center rounded-full border-0 bg-surface-hover px-4 text-sm text-ink-muted">
            <Tag
              closable={!isSaving}
              variant="light"
              className="max-w-full"
              onClose={() => onRemoveTag(tag)}>
              {tag}
            </Tag>
          </div>
        ))}
      </div>
    </section>
  )
}
