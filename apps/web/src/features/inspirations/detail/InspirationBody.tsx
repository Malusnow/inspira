import type { InspirationItem } from "@inspira/contracts"

import { buildInspirationPreview } from "../preview/buildInspirationPreview"
import { InspirationPreview } from "../preview/InspirationPreview"
import { PageSnapshotFrame } from "../preview/PageSnapshotFrame"

export interface InspirationBodyProps {
  note: InspirationItem
}

export function InspirationBody({ note }: InspirationBodyProps) {
  if (note.type === "page") {
    return (
      <PageSnapshotFrame
        title={note.title || "Saved page snapshot"}
        url={note.pageSnapshot?.htmlUrl}
        interactive
        className="h-[calc(100svh-8rem)] min-h-[620px] w-full max-w-[1180px] shadow-sm"
      />
    )
  }

  if (note.type === "image") {
    return note.primaryAssetUrl ? (
      <img
        src={note.primaryAssetUrl}
        alt={note.title || "Saved image"}
        className="max-h-[calc(100svh-10rem)] max-w-full rounded-lg object-contain"
      />
    ) : (
      <div className="grid min-h-80 w-full max-w-130 place-items-center rounded-lg border border-dashed border-line bg-surface px-6 text-center text-sm text-ink-muted">
        图片暂不可用
      </div>
    )
  }

  const preview = buildInspirationPreview({
    content: note.content,
    title: note.type === "quote" ? undefined : note.title,
    mediaAssets: note.mediaAssets
  })

  return (
    <div className="w-full max-w-130">
      <InspirationPreview content={preview} variant="detail" />
    </div>
  )
}
