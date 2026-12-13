import { useCreateBlockNote } from "@blocknote/react"
import {
  NOTE_MEDIA_REFERENCE_PREFIX,
  type InspirationItem
} from "@inspira/contracts"
import { useConvex } from "convex/react"
import { useEffect, useRef, useState } from "react"

import { useAsyncAction } from "../../../hooks/useAsyncAction"
import { saveNote, uploadNoteImage } from "./composerService"
import {
  parseMarkdownPreservingBlankParagraphs,
  replaceMarkdownImageUrls,
  serializeDocumentToMarkdown
} from "./noteMarkdown"

export function useNoteComposer(
  note: InspirationItem | undefined,
  onFinish: () => void
) {
  const client = useConvex()
  const editor = useCreateBlockNote()
  const action = useAsyncAction<"save" | "upload">()
  const initializedIdRef = useRef<string | null>(null)
  // 临时地址只用于展示，保存前必须根据此映射还原成资源 ID。
  const displayUrlAssetIdsRef = useRef(new Map<string, string>())
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const activeRef = useRef(true)
  useEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
    }
  }, [])
  useEffect(() => {
    const sessionId = note?.id ?? "new"
    // 同一编辑会话只加载一次，防止实时数据或媒体地址刷新覆盖草稿。
    if (initializedIdRef.current === sessionId) return
    initializedIdRef.current = sessionId
    if (!note?.content) {
      displayUrlAssetIdsRef.current.clear()
      return
    }

    try {
      displayUrlAssetIdsRef.current.clear()
      const editorContent = replaceMarkdownImageUrls(
        note.content,
        (url, alt) => {
          if (!url.startsWith("inspira-media:")) return undefined

          const assetId = url.slice("inspira-media:".length)
          const displayUrl = note.mediaAssets?.[assetId]?.url

          if (!displayUrl) return undefined

          displayUrlAssetIdsRef.current.set(displayUrl, assetId)

          return `![${alt}](${displayUrl})`
        }
      )
      const blocks = parseMarkdownPreservingBlankParagraphs(
        editor,
        editorContent
      )
      editor.replaceBlocks(
        editor.document,
        blocks.length > 0
          ? blocks
          : [{ type: "paragraph", content: editorContent }]
      )
    } catch {
      throw new Error("正文加载失败，请关闭后重试。")
    }
  }, [editor, note?.id, note?.content, note?.mediaAssets])

  async function save() {
    const result = await action.run("save", async () => {
      setStatusMessage(null)
      let content: string
      try {
        content = replaceMarkdownImageUrls(
          serializeDocumentToMarkdown(editor),
          (url, alt) => {
            const assetId = displayUrlAssetIdsRef.current.get(url)
            return assetId
              ? `![${alt}](${NOTE_MEDIA_REFERENCE_PREFIX}${assetId})`
              : undefined
          }
        )
      } catch {
        return {
          ok: false as const,
          message: "正文读取失败，内容已保留，请重试。"
        }
      }
      return saveNote(client, content, note?.id)
    })
    // 请求结束时浮层可能已关闭，不能再更新旧编辑器或触发关闭回调。
    if (!result || !activeRef.current) return
    if (!result.ok) setStatusMessage(result.message)
    else onFinish()
  }

  async function insertImage(file: File | undefined) {
    if (!file) return
    await action.run("upload", async () => {
      let anchorId: string
      try {
        anchorId = editor.getTextCursorPosition().block.id
      } catch {
        setStatusMessage("无法确定图片插入位置，请点击正文后重试。")
        return
      }
      setStatusMessage("图片上传中…")
      const result = await uploadNoteImage(client, file)
      // 上传不会随浮层关闭而自动取消，关闭后不再向旧编辑器插入图片。
      if (!activeRef.current) return
      if (!result.ok) {
        setStatusMessage(result.message)
        return
      }
      const { assetId, url } = result.value
      try {
        displayUrlAssetIdsRef.current.set(url, assetId)
        const anchor =
          editor.getBlock(anchorId) ??
          editor.document[editor.document.length - 1]
        editor.insertBlocks(
          [{ type: "image", props: { url, name: file.name } }],
          anchor,
          "after"
        )
        setStatusMessage("图片已插入，保存后会出现在笔记中。")
      } catch {
        setStatusMessage("图片插入失败，请重试。")
      }
    })
  }

  return {
    editor,
    statusMessage,
    isBusy: action.isBusy,
    save,
    insertImage
  }
}
