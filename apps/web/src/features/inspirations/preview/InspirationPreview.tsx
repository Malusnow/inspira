import { PREVIEW_BLOCK_LIMIT } from "./buildInspirationPreview"
import type {
  InspirationPreviewBlock,
  InspirationPreview as InspirationPreviewValue
} from "./buildInspirationPreview"

export interface InspirationPreviewProps {
  content: InspirationPreviewValue
  variant: "card" | "detail" | "compact"
}

type PreviewSize = "card" | "detail" | "compact"

interface PreviewSizeStyles {
  heading: string
  body: string
  quote: string
  code: string
  codeInner: string
  checklistBox: string
  spacer: string
}

const PREVIEW_SIZE_STYLES: Record<PreviewSize, PreviewSizeStyles> = {
  card: {
    heading: "text-[24px] leading-snug",
    body: "text-[20px] leading-relaxed",
    quote: "text-[16px] leading-relaxed",
    code: "px-4 py-3 text-[16px] leading-relaxed",
    codeInner: "line-clamp-5",
    checklistBox: "mt-[5px] size-4",
    spacer: "h-[1.45rem]"
  },
  detail: {
    heading: "text-[24px] leading-snug",
    body: "text-[20px] leading-relaxed",
    quote: "text-[16px] leading-relaxed",
    code: "px-4 py-3 text-[16px] leading-relaxed",
    codeInner: "",
    checklistBox: "mt-[5px] size-4",
    spacer: "h-[1.45rem]"
  },
  compact: {
    heading: "text-[15px] leading-snug",
    body: "text-[12.5px] leading-[1.4]",
    quote: "text-[12.5px] leading-[1.4]",
    code: "px-2 py-1.5 text-[11px] leading-4",
    codeInner: "line-clamp-4",
    checklistBox: "mt-[3px] size-3",
    spacer: "h-[0.7rem]"
  }
}

function PreviewBlock({
  block,
  size = "card"
}: {
  block: InspirationPreviewBlock
  size?: PreviewSize
}) {
  const styles = PREVIEW_SIZE_STYLES[size]

  switch (block.kind) {
    case "heading":
      return (
        <strong
          className={`block break-words font-semibold text-ink-strong ${styles.heading}`}>
          {block.text}
        </strong>
      )
    case "checklist":
      return (
        <span
          className={`flex min-w-0 items-start gap-2 text-ink-strong ${styles.body}`}>
          <span
            aria-hidden="true"
            className={`shrink-0 rounded-full border ${styles.checklistBox} ${
              block.checked
                ? "border-brand bg-brand"
                : "border-line-strong bg-transparent"
            }`}
          />
          <span
            className={`min-w-0 break-words ${
              block.checked ? "text-ink-muted line-through" : ""
            }`}>
            {block.text}
          </span>
        </span>
      )
    case "quote":
      return (
        <span
          className={`block w-fit max-w-full break-words bg-note-highlight px-2 py-1 font-medium text-ink-strong ${styles.quote}`}>
          {block.text}
        </span>
      )
    case "code":
      return (
        <pre
          className={`max-w-full rounded-md bg-note-code font-mono text-ink-strong ${styles.code}`}>
          <code
            className={`whitespace-pre-wrap break-words ${styles.codeInner}`}>
            {block.text}
          </code>
        </pre>
      )
    case "divider":
      return <span className="block h-px w-full bg-line-strong" />
    case "spacer":
      return <span aria-hidden="true" className={`block ${styles.spacer}`} />
    case "media":
      return block.url ? (
        <img
          src={block.url}
          alt={block.text || "Note media"}
          className="max-h-80 w-full rounded-md object-cover"
          loading="lazy"
        />
      ) : (
        <span
          className={`block rounded-md border border-dashed border-line px-3 py-4 text-center text-ink-muted ${styles.quote}`}>
          图片暂不可用
        </span>
      )
    case "text":
    default:
      return (
        <span className={`block break-words text-ink-strong ${styles.body}`}>
          {block.text}
        </span>
      )
  }
}

const VARIANT_STYLES = {
  card: {
    root: "flex min-w-0 flex-1 flex-col",
    title: "line-clamp-2 text-[19px]",
    body: "mt-3 max-h-[220px] gap-2.5 overflow-hidden"
  },
  detail: {
    root: "flex min-w-0 flex-1 flex-col",
    title: "text-[19px]",
    body: "mt-5 gap-2.5"
  },
  compact: {
    root: "flex size-full min-w-0 flex-col overflow-hidden px-3 py-2.5",
    title: "line-clamp-2 text-[13px]",
    body: "mt-1.5 gap-1.5 overflow-hidden"
  }
}

export function InspirationPreview({
  content,
  variant
}: InspirationPreviewProps) {
  const styles = VARIANT_STYLES[variant]
  const blocks =
    variant === "detail"
      ? content.blocks
      : content.blocks.slice(0, PREVIEW_BLOCK_LIMIT)
  return (
    <div className={styles.root}>
      {content.title ? (
        <strong
          className={`break-words font-semibold leading-snug text-ink-strong ${styles.title}`}>
          {content.title}
        </strong>
      ) : null}
      {blocks.length > 0 ? (
        <div className={`flex min-w-0 flex-col ${styles.body}`}>
          {blocks.map((block, index) => (
            <PreviewBlock
              key={`${block.kind}-${index}`}
              block={block}
              size={variant}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
