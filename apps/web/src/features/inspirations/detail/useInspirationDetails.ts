import {
  NOTE_TAG_MAX_COUNT,
  NOTE_TAG_MAX_LENGTH,
  type InspirationItem,
  type UpdateInspirationInput
} from "@inspira/contracts"
import { useConvex } from "convex/react"
import { useState } from "react"

import { useAsyncAction } from "../../../hooks/useAsyncAction"
import { updateInspiration } from "../inspirationService"

type DetailsDraft = Pick<UpdateInspirationInput, "title" | "notes" | "tags">

export function useInspirationDetails(note: InspirationItem) {
  const client = useConvex()
  const action = useAsyncAction()
  // 只保存用户改动的字段；其他字段直接读取实时数据，不复制服务端状态。
  const [draft, setDraft] = useState<DetailsDraft>({})
  const title = draft.title ?? note.title ?? ""
  const notes = draft.notes ?? note.notes ?? ""
  const tags = draft.tags ?? note.tags
  const [tagInput, setTagInput] = useState("")
  const isSaving = action.isBusy
  const [saveError, setSaveError] = useState<string | null>(null)
  const isTitleEditable = note.type === "note"
  const nextTag = tagInput.trim()
  const canAddTag =
    !isSaving &&
    nextTag.length > 0 &&
    nextTag.length <= NOTE_TAG_MAX_LENGTH &&
    tags.length < NOTE_TAG_MAX_COUNT &&
    !tags.includes(nextTag)

  async function persist(patch = draft) {
    if (action.isRunning() || Object.keys(patch).length === 0) return
    const payload: UpdateInspirationInput = {
      id: note.id,
      ...patch
    }
    const result = await action.run("save", () => {
      setSaveError(null)
      return updateInspiration(client, payload)
    })
    if (!result) return
    if (result.ok) setDraft({})
    else setSaveError(result.message)
  }

  function changeTitle(value: string) {
    if (!isTitleEditable || action.isRunning()) return
    setDraft((current) => ({ ...current, title: value }))
  }

  function changeNotes(value: string) {
    if (action.isRunning()) return
    setDraft((current) => ({ ...current, notes: value }))
  }

  function addTag() {
    if (!canAddTag || action.isRunning()) return
    const nextDraft = { ...draft, tags: [...tags, nextTag] }
    setDraft(nextDraft)
    setTagInput("")
    void persist(nextDraft)
  }

  function removeTag(tag: string) {
    if (action.isRunning() || !tags.includes(tag)) return
    const nextDraft = { ...draft, tags: tags.filter((item) => item !== tag) }
    setDraft(nextDraft)
    void persist(nextDraft)
  }

  return {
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
    changeTagInput: setTagInput,
    addTag,
    removeTag,
    save: () => persist()
  }
}
