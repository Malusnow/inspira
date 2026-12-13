import "@blocknote/core/fonts/inter.css"
import "@blocknote/mantine/style.css"

import { BlockNoteView } from "@blocknote/mantine"
import {
  getDefaultReactSlashMenuItems,
  SuggestionMenuController
} from "@blocknote/react"
import type { InspirationItem } from "@inspira/contracts"
import { useId, useRef, type KeyboardEvent } from "react"
import { createPortal } from "react-dom"
import { CloseIcon } from "tdesign-icons-react"

import { useNoteComposer } from "./useNoteComposer"

export interface NoteComposerProps {
  controlsVisible: boolean
  surfaceState: "entering" | "open" | "leaving"
  note?: InspirationItem
  onDismiss: () => void
  onFinish: () => void
}

const allowedSlashItems = new Set([
  "Heading 1",
  "Check List",
  "Image",
  "Divider",
  "Quote",
  "Code Block"
])

function matchSlashItems(
  items: ReturnType<typeof getDefaultReactSlashMenuItems>,
  query: string
) {
  const normalizedQuery = query.toLowerCase()

  return items.filter((item) => {
    if (!allowedSlashItems.has(item.title)) return false
    if (!normalizedQuery) return true

    const aliases =
      item.title === "Image" ? " addimage add image picture photo 图片" : ""

    return `${item.title}${aliases}`.toLowerCase().includes(normalizedQuery)
  })
}

export function NoteComposer({
  controlsVisible,
  surfaceState,
  note,
  onDismiss,
  onFinish
}: NoteComposerProps) {
  const formId = useId()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const { editor, statusMessage, isBusy, save, insertImage } = useNoteComposer(
    note,
    onFinish
  )

  function requestImageUpload() {
    if (!isBusy) imageInputRef.current?.click()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      event.stopPropagation()
      void save()
    }
  }

  const fixedControls =
    typeof document === "undefined"
      ? null
      : createPortal(
          <>
            <button
              type="button"
              title="Close"
              aria-label="Close"
              onClick={onDismiss}
              data-surface-state={surfaceState}
              className={`inspiration-control fixed right-6 top-6 z-[60] grid size-8 place-items-center rounded-full border-0 bg-surface/70 text-lg text-ink-muted shadow-sm backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                controlsVisible ? "" : "inspiration-control--hidden-up"
              }`}>
              <CloseIcon />
            </button>

            <footer
              data-surface-state={surfaceState}
              className="inspiration-control-bar pointer-events-none fixed inset-x-0 bottom-8 z-[60] flex items-center justify-end gap-4 px-6 sm:px-10">
              {statusMessage ? (
                <p
                  role="status"
                  className={`inspiration-control max-w-[min(360px,52vw)] text-right text-xs font-medium text-ink-muted ${
                    controlsVisible ? "" : "inspiration-control--hidden-down"
                  }`}>
                  {statusMessage}
                </p>
              ) : null}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ""
                  void insertImage(file)
                }}
              />
              <button
                form={formId}
                type="submit"
                disabled={isBusy}
                className={`inspiration-control pointer-events-auto rounded-full border border-line bg-surface/88 px-7 py-3 text-xs font-semibold uppercase text-ink-muted shadow-[0_18px_42px_rgb(37_43_53_/_0.16)] backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:opacity-60 ${
                  controlsVisible ? "" : "inspiration-control--hidden-down"
                }`}>
                Save (Ctrl+Enter)
              </button>
            </footer>
          </>,
          document.body
        )

  return (
    <>
      <form
        id={formId}
        className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-6 py-7 sm:px-10 lg:px-12"
        onKeyDownCapture={handleKeyDown}
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}>
        <div className="flex flex-1 items-start pt-[10svh] sm:pt-[12svh]">
          <div className="inspiration-editor w-full">
            <BlockNoteView
              editor={editor}
              slashMenu={false}
              formattingToolbar={false}
              linkToolbar={false}
              filePanel={false}
              sideMenu={false}
              tableHandles={false}
              theme="light">
              <SuggestionMenuController
                triggerCharacter="/"
                getItems={async (query) =>
                  matchSlashItems(
                    getDefaultReactSlashMenuItems(editor).map((item) =>
                      item.title === "Image"
                        ? {
                            ...item,
                            onItemClick: () => requestImageUpload()
                          }
                        : item
                    ),
                    query
                  )
                }
              />
            </BlockNoteView>
          </div>
        </div>
      </form>
      {fixedControls}
    </>
  )
}
