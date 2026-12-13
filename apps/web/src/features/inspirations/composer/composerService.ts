import {
  MEDIA_IMAGE_MAX_BYTES,
  MEDIA_IMAGE_MIME_TYPES,
  NOTE_CONTENT_MAX_LENGTH
} from "@inspira/contracts"
import type { ConvexReactClient } from "convex/react"

import { api } from "../../../../../../convex/_generated/api"
import {
  toInspirationId,
  toMediaAssetId,
  toStorageId
} from "../../../lib/convexIds"
import { runService } from "../../../lib/serviceResult"
import type { ServiceResult } from "../../../lib/serviceResult"

export async function saveNote(
  client: ConvexReactClient,
  content: string,
  id?: string
) {
  if (!content.trim())
    return { ok: false as const, message: "先写一点内容再保存。" }
  if (content.length > NOTE_CONTENT_MAX_LENGTH)
    return { ok: false as const, message: "正文超出长度限制，请缩短后保存。" }
  return runService(
    () =>
      id
        ? client.mutation(api.inspirations.update, {
            id: toInspirationId(id),
            content
          })
        : client.mutation(api.inspirations.createNote, { content }),
    "保存失败，内容已保留，请重试。"
  )
}

export async function uploadNoteImage(
  client: ConvexReactClient,
  file: File
): Promise<ServiceResult<{ assetId: string; url: string }>> {
  if (!(MEDIA_IMAGE_MIME_TYPES as readonly string[]).includes(file.type))
    return { ok: false, message: "仅支持 JPG、PNG、WebP 或 GIF 图片。" }
  if (file.size > MEDIA_IMAGE_MAX_BYTES)
    return { ok: false, message: "图片不能超过 20MB。" }
  return runService(async () => {
    const intent = {
      kind: "noteImage" as const,
      usage: "noteEmbed" as const,
      mimeType: file.type,
      byteSize: file.size
    }
    const { uploadUrl } = await client.mutation(api.media.requestUpload, intent)
    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file
    })
    if (!response.ok) throw new Error("Upload failed")
    const result: unknown = await response.json()
    if (
      !result ||
      typeof result !== "object" ||
      !("storageId" in result) ||
      typeof result.storageId !== "string"
    )
      throw new Error("Invalid upload response")
    const { assetId } = await client.mutation(api.media.finalizeUpload, {
      ...intent,
      storageId: toStorageId(result.storageId)
    })
    const asset = await client.query(api.media.getAssetUrl, {
      assetId: toMediaAssetId(assetId)
    })
    if (!asset?.url) throw new Error("Image unavailable")
    return { assetId, url: asset.url }
  }, "图片上传失败，请稍后再试。")
}
