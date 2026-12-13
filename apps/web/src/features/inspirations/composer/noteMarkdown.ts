import type { Block, BlockNoteEditor, PartialBlock } from "@blocknote/core"

type Editor = Pick<
  BlockNoteEditor,
  "document" | "blocksToMarkdownLossy" | "tryParseMarkdownToBlocks"
>

function isEmptyParagraphBlock(block: Block | PartialBlock) {
  return (
    block.type === "paragraph" &&
    Array.isArray(block.content) &&
    block.content.length === 0
  )
}

export function serializeDocumentToMarkdown(editor: Editor) {
  return (editor.document as Block[])
    .map((block: Block) =>
      isEmptyParagraphBlock(block)
        ? ""
        : editor.blocksToMarkdownLossy([block]).replace(/\n+$/g, "")
    )
    .join("\n\n")
}

function replaceInlineImageUrls(
  line: string,
  getReplacement: (url: string, alt: string) => string | undefined
) {
  let output = ""
  let index = 0
  while (index < line.length) {
    if (line[index] === "\\") {
      output += line.slice(index, index + 2)
      index += 2
      continue
    }
    const code = /^`+/.exec(line.slice(index))
    if (code) {
      const end = line.indexOf(code[0], index + code[0].length)
      if (end !== -1) {
        const next = end + code[0].length
        output += line.slice(index, next)
        index = next
        continue
      }
    }
    const image = /^!\[((?:\\.|[^\]\\])*)\]\(/.exec(line.slice(index))
    if (!image) {
      output += line[index]
      index++
      continue
    }
    const start = index + image[0].length
    let end = start
    let depth = 1
    let quote = ""
    let inAngle = false
    // 图片地址可能包含括号；只在外层右括号闭合时结束，转义字符不参与计数。
    for (; end < line.length; end++) {
      const char = line[end]
      if (char === "\\") {
        end++
        continue
      }
      if (quote) {
        if (char === quote) quote = ""
        continue
      }
      if (inAngle) {
        if (char === ">") inAngle = false
        continue
      }
      if (char === "<" && end === start) {
        inAngle = true
        continue
      }
      if ((char === '"' || char === "'") && /\s/.test(line[end - 1])) {
        quote = char
        continue
      }
      if (char === "(") depth++
      if (char === ")") {
        depth--
        if (depth === 0) break
      }
    }
    if (depth !== 0) {
      output += line[index]
      index++
      continue
    }
    const destination = line.slice(start, end)
    const urlMatch = /^(?:<([^>]*)>|((?:\\.|[^\s])+))/.exec(destination)
    if (!urlMatch) {
      output += line.slice(index, end + 1)
      index = end + 1
      continue
    }
    const url = (urlMatch[1] ?? urlMatch[2]).replace(/\\([\\()])/g, "$1")
    const replacement = getReplacement(url, image[1])
    const suffix = destination.slice(urlMatch[0].length)
    if (replacement === undefined) output += line.slice(index, end + 1)
    else if (suffix && replacement.endsWith(")"))
      output += `${replacement.slice(0, -1)}${suffix})`
    else output += replacement
    index = end + 1
  }
  return output
}

export function replaceMarkdownImageUrls(
  markdown: string,
  getReplacement: (url: string, alt: string) => string | undefined
) {
  let fence: { marker: string; length: number } | undefined
  return markdown
    .split(/(\r?\n)/)
    .map((line) => {
      const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
      if (fence) {
        if (
          marker &&
          marker[1][0] === fence.marker &&
          marker[1].length >= fence.length &&
          !marker[2].trim()
        )
          fence = undefined
        return line
      }
      if (marker) {
        fence = { marker: marker[1][0], length: marker[1].length }
        return line
      }
      return replaceInlineImageUrls(line, getReplacement)
    })
    .join("")
}

export function parseMarkdownPreservingBlankParagraphs(
  editor: Editor,
  markdown: string
) {
  const blocks: PartialBlock[] = []
  const lines = markdown.split(/\r?\n/)
  let pendingLines: string[] = []
  let blankLineCount = 0
  let inCodeFence = false

  function flushPendingLines() {
    if (pendingLines.length === 0) return

    const parsedBlocks = editor.tryParseMarkdownToBlocks(
      pendingLines.join("\n")
    ) as Block[]

    blocks.push(
      ...(parsedBlocks.length > 0
        ? parsedBlocks
        : [{ type: "paragraph" as const, content: pendingLines.join("\n") }])
    )
    pendingLines = []
  }

  function flushBlankLines() {
    if (blankLineCount === 0) return

    // 序列化时用额外空行表示空段落，这里按相同规则还原，不能直接合并空行。
    const spacerCount = Math.floor(blankLineCount / 2)

    for (let index = 0; index < spacerCount; index += 1) {
      blocks.push({ type: "paragraph", content: "" })
    }

    blankLineCount = 0
  }

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      flushBlankLines()
      pendingLines.push(line)
      inCodeFence = !inCodeFence
      continue
    }

    if (!inCodeFence && line.trim() === "") {
      flushPendingLines()
      blankLineCount += 1
      continue
    }

    flushBlankLines()
    pendingLines.push(line)
  }

  flushPendingLines()
  flushBlankLines()

  return blocks
}
