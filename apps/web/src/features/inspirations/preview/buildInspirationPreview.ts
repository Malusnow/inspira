export const PREVIEW_BLOCK_LIMIT = 7

export type InspirationPreviewKind =
  | "text"
  | "heading"
  | "checklist"
  | "quote"
  | "code"
  | "divider"
  | "spacer"
  | "media"

export interface InspirationPreviewBlock {
  kind: InspirationPreviewKind
  text?: string
  checked?: boolean
  assetId?: string
  url?: string
}

export interface InspirationPreview {
  title?: string
  blocks: InspirationPreviewBlock[]
}

export interface InspirationPreviewSource {
  content: string
  title?: string
  mediaAssets?: Record<string, { url?: string }>
}

function cleanInlineMarkdown(value: string) {
  // 代码片段内的符号保持原样；普通文本只移除成对标记，不删除独立标点。
  return value
    .split(/(`+[^`]+`+)/g)
    .map((part) => {
      if (part.startsWith("`")) return part.replace(/^(`+)([\s\S]*?)\1$/, "$2")
      return part
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(
          /(?<![\p{L}\p{N}_])(\*\*|__|~~)(?=\S)(.+?\S|\S)\1(?![\p{L}\p{N}_])/gu,
          "$2"
        )
        .replace(
          /(?<![\p{L}\p{N}_])([*_])(?=\S)([^*_]*?\S|[^\s*_])\1(?![\p{L}\p{N}_])/gu,
          "$2"
        )
    })
    .join("")
    .trim()
}

function isFence(line: string) {
  return line.trim().startsWith("```")
}

function parseMarkdownBlocks(content: string) {
  const blocks: InspirationPreviewBlock[] = []
  const lines = content.split(/\r?\n/)
  let paragraph: string[] = []
  let code: string[] = []
  let blankLineCount = 0
  let inCode = false

  function flushParagraph() {
    if (paragraph.length === 0) return

    const text = cleanInlineMarkdown(paragraph.join(" "))
    if (text) {
      blocks.push({ kind: "text", text })
    }
    paragraph = []
  }

  function flushCode() {
    const text = code.join("\n").trim()
    if (text) {
      blocks.push({ kind: "code", text })
    }
    code = []
  }

  function flushBlankLines() {
    if (blankLineCount === 0) return

    const spacerCount = Math.floor(blankLineCount / 2)

    for (let index = 0; index < spacerCount; index += 1) {
      blocks.push({ kind: "spacer" })
    }

    blankLineCount = 0
  }

  for (const line of lines) {
    if (isFence(line)) {
      flushBlankLines()
      if (inCode) {
        flushCode()
        inCode = false
      } else {
        flushParagraph()
        inCode = true
      }
      continue
    }

    if (inCode) {
      code.push(line)
      continue
    }

    const trimmed = line.trim()

    if (!trimmed) {
      flushParagraph()
      blankLineCount += 1
      continue
    }

    flushBlankLines()

    const media = /^!\[[^\]]*]\(inspira-media:([^)]+)\)$/.exec(trimmed)
    if (media) {
      flushParagraph()
      blocks.push({ kind: "media", assetId: media[1] })
      continue
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (heading) {
      flushParagraph()
      blocks.push({
        kind: "heading",
        text: cleanInlineMarkdown(heading[2])
      })
      continue
    }

    const checklist = /^[-*]\s+\[( |x|X)\]\s+(.+)$/.exec(trimmed)
    if (checklist) {
      flushParagraph()
      blocks.push({
        kind: "checklist",
        checked: checklist[1].toLowerCase() === "x",
        text: cleanInlineMarkdown(checklist[2])
      })
      continue
    }

    if (trimmed.startsWith(">")) {
      flushParagraph()
      blocks.push({
        kind: "quote",
        text: cleanInlineMarkdown(trimmed.replace(/^>\s?/, ""))
      })
      continue
    }

    if (/^---+$/.test(trimmed)) {
      flushParagraph()
      blocks.push({ kind: "divider" })
      continue
    }

    paragraph.push(trimmed)
  }

  if (inCode) flushCode()
  flushParagraph()
  flushBlankLines()

  return blocks.filter(
    (block) =>
      block.kind === "divider" ||
      block.kind === "spacer" ||
      block.kind === "media" ||
      block.text
  )
}

export function buildInspirationPreview(
  source: InspirationPreviewSource
): InspirationPreview {
  const parsedBlocks = parseMarkdownBlocks(source.content)
  const firstHeading = parsedBlocks.find((block) => block.kind === "heading")
  const explicitTitle = source.title?.trim()
  const title = explicitTitle || firstHeading?.text
  const blocks = explicitTitle
    ? parsedBlocks
    : parsedBlocks.filter((block) => block !== firstHeading)
  const renderableBlocks = blocks.filter(
    (block, index, all) =>
      block.kind !== "spacer" || (index > 0 && index < all.length - 1)
  )
  return {
    title:
      title || (renderableBlocks.length === 0 ? "Untitled note" : undefined),
    blocks: renderableBlocks.map((block) =>
      block.kind === "media" && block.assetId
        ? { ...block, url: source.mediaAssets?.[block.assetId]?.url }
        : block
    )
  }
}
