import {
  saveCapture,
  updateCaptureDetails as updateDetails
} from "~/api/capture"
import { queryActiveTab } from "~/lib/browser"
import type { CaptureIntent, CaptureOutcome } from "~/lib/messages"
import { readPageSnapshot, type PageSnapshot } from "~/lib/page-snapshot"
import { isCapturableUrl, toCapturableUrl } from "~/lib/url"

const SOURCE_UNAVAILABLE_MESSAGE = "这个页面不支持读取内容。"

function failed(): CaptureOutcome {
  return {
    status: "failed",
    code: "SOURCE_UNAVAILABLE",
    message: SOURCE_UNAVAILABLE_MESSAGE
  }
}

function createClientRequestId() {
  return crypto.randomUUID()
}

async function captureActivePage(): Promise<CaptureOutcome> {
  const tab = await queryActiveTab()

  if (!tab?.id || !isCapturableUrl(tab.url)) {
    return failed()
  }

  let snapshot: PageSnapshot = {}

  try {
    snapshot = await readPageSnapshot(tab.id)
  } catch {
    return failed()
  }

  return saveCapture({
    clientRequestId: createClientRequestId(),
    kind: "page",
    sourceUrl: tab.url,
    pageTitle: snapshot.title,
    description: snapshot.description,
    snapshotHtml: snapshot.html,
    capturedAt: Date.now()
  })
}

async function captureQuote(
  intent: Extract<CaptureIntent, { kind: "quote" }>
): Promise<CaptureOutcome> {
  const sourceUrl = isCapturableUrl(intent.sourceUrl)
    ? intent.sourceUrl
    : undefined
  const selectedText = intent.selectedText.trim()

  if (!sourceUrl || !selectedText) {
    return failed()
  }

  return saveCapture({
    clientRequestId: createClientRequestId(),
    kind: "quote",
    sourceUrl,
    pageTitle: intent.pageTitle,
    selectedText,
    capturedAt: Date.now()
  })
}

async function captureImage(
  intent: Extract<CaptureIntent, { kind: "image" }>
): Promise<CaptureOutcome> {
  const sourceUrl = isCapturableUrl(intent.sourceUrl)
    ? intent.sourceUrl
    : undefined
  const imageUrl = toCapturableUrl(intent.imageUrl, sourceUrl)

  if (!imageUrl) {
    return failed()
  }

  return saveCapture({
    clientRequestId: createClientRequestId(),
    kind: "image",
    imageUrl,
    sourceUrl,
    pageTitle: intent.pageTitle,
    capturedAt: Date.now()
  })
}

export async function captureIntent(
  intent: CaptureIntent
): Promise<CaptureOutcome> {
  switch (intent.kind) {
    case "page":
      return await captureActivePage()
    case "quote":
      return await captureQuote(intent)
    case "image":
      return await captureImage(intent)
  }
}

export function updateCaptureDetails(
  inspirationId: string,
  tags: string[],
  note?: string
) {
  return updateDetails(inspirationId, tags, note)
}
