import { NOTE_TAG_MAX_COUNT } from "@inspira/contracts"
import { useRef, useState } from "react"

import { updateCaptureDetails } from "~/services/popup-capture"

export function useCaptureDetails(inspirationId: string) {
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [note, setNote] = useState("")
  const [detailsFailed, setDetailsFailed] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const submittingRef = useRef(false)

  function changeTags(nextTags: string[]) {
    setTags(nextTags)
  }

  function changeNote(value: string) {
    setNote(value)
  }

  function changeTagInput(value: string) {
    setTagInput(value)
  }

  /** 将输入框内容确认为标签，无效或重复内容直接忽略。 */
  function commitTagInput() {
    const tag = tagInput.trim()
    setTagInput("")

    if (!tag || tags.includes(tag) || tags.length >= NOTE_TAG_MAX_COUNT) {
      return
    }

    changeTags([...tags, tag])
  }

  function removeTag(tag: string) {
    changeTags(tags.filter((item) => item !== tag))
  }

  function removeLastTag() {
    if (tags.length > 0) {
      changeTags(tags.slice(0, -1))
    }
  }

  /** 一次提交完整的标签和备注，返回是否保存成功。 */
  async function submitDetails() {
    if (submittingRef.current) return false

    const inputTag = tagInput.trim()
    const nextTags =
      inputTag && !tags.includes(inputTag) && tags.length < NOTE_TAG_MAX_COUNT
        ? [...tags, inputTag]
        : tags
    const nextNote = note.trim()

    setTagInput("")
    setTags(nextTags)

    if (nextTags.length === 0 && !nextNote) {
      return true
    }

    submittingRef.current = true
    setIsSaving(true)
    setDetailsFailed(false)

    try {
      const saved = await updateCaptureDetails(
        inspirationId,
        nextTags,
        nextNote || undefined
      )
      setDetailsFailed(!saved)
      return saved
    } finally {
      submittingRef.current = false
      setIsSaving(false)
    }
  }

  return {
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
  }
}
