import {
  CAPTURE_NOTE_MAX_LENGTH,
  NOTE_TAG_MAX_LENGTH
} from "@inspira/contracts"

import { BrandMark } from "~/components/brand-mark"
import { Divider } from "~/components/divider"
import { PopupFrame } from "~/components/popup-frame"
import { PopupLink } from "~/components/popup-link"
import { useCaptureDetails } from "~/hooks/use-capture-details"

const DETAILS_FAILED_COPY = "补充内容还没有保存成功，请再次点击完成重试。"

export function SavedState({
  inspirationId,
  landingUrl,
  onClose
}: {
  inspirationId: string
  landingUrl: string
  onClose?: () => void
}) {
  const {
    tags,
    tagInput,
    note,
    detailsFailed,
    isSaving,
    changeNote,
    changeTagInput,
    commitTagInput,
    removeTag,
    removeLastTag,
    submitDetails
  } = useCaptureDetails(inspirationId)

  const finishEditing = async () => {
    if (await submitDetails()) {
      onClose?.()
    }
  }

  return (
    <PopupFrame>
      <div className="saved-state">
        <div className="saved-state__header">
          <BrandMark />
          <span className="saved-state__title">已保存到 Inspira</span>
        </div>
        <Divider />

        <div className="saved-state__section">
          <div className="saved-state__tags">
            {tags.map((tag) => (
              <span key={tag} className="saved-state__tag">
                {tag}
                <button
                  type="button"
                  className="saved-state__remove-tag"
                  aria-label={`移除标签 ${tag}`}
                  onClick={() => removeTag(tag)}>
                  ×
                </button>
              </span>
            ))}
            <input
              className="inspira-field saved-state__tag-input"
              value={tagInput}
              maxLength={NOTE_TAG_MAX_LENGTH}
              placeholder="添加标签…"
              onChange={(event) => changeTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault()
                  commitTagInput()
                } else if (
                  event.key === "Backspace" &&
                  !tagInput &&
                  tags.length > 0
                ) {
                  removeLastTag()
                }
              }}
              onBlur={commitTagInput}
            />
          </div>
        </div>

        <Divider />

        <div className="saved-state__section">
          <textarea
            className="inspira-field saved-state__note"
            value={note}
            maxLength={CAPTURE_NOTE_MAX_LENGTH}
            placeholder="写点备注…"
            onChange={(event) => changeNote(event.target.value)}
          />
        </div>

        {detailsFailed ? (
          <div className="saved-state__error">{DETAILS_FAILED_COPY}</div>
        ) : null}

        <div className="saved-state__footer">
          <PopupLink href={landingUrl} className="saved-state__link">
            在 Inspira 中查看
          </PopupLink>
          <button
            type="button"
            className="saved-state__submit"
            disabled={isSaving}
            onClick={() => void finishEditing()}>
            {isSaving ? "保存中…" : "完成"}
          </button>
        </div>
      </div>
    </PopupFrame>
  )
}
