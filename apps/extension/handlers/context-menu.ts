import { openPopup, setBadgeText } from "~/lib/browser"
import type { CaptureIntent } from "~/lib/messages"
import { storePendingCapture } from "~/services/pending-capture"

export const MENU_SAVE_QUOTE = "inspira-save-quote"
export const MENU_SAVE_IMAGE = "inspira-save-image"

/** Auto-open failed (old Chrome), so the badge asks the user to click instead. */
const BADGE_PENDING = "..."
const BADGE_FAILED = "!"

type ContextMenuClickInfo = {
  menuItemId: string | number
  selectionText?: string
  srcUrl?: string
}

type ContextMenuTab = {
  url?: string
  title?: string
}

// 组装 capture intent 对象
function createCaptureIntent(
  info: ContextMenuClickInfo,
  tab?: ContextMenuTab
): CaptureIntent | undefined {
  const sourceUrl = tab?.url
  const pageTitle = tab?.title

  if (info.menuItemId === MENU_SAVE_QUOTE) {
    return info.selectionText && sourceUrl
      ? {
          kind: "quote",
          sourceUrl,
          selectedText: info.selectionText,
          pageTitle
        }
      : undefined
  }

  if (info.menuItemId === MENU_SAVE_IMAGE && info.srcUrl) {
    return {
      kind: "image",
      imageUrl: info.srcUrl,
      sourceUrl,
      pageTitle
    }
  }

  return undefined
}

// 将 capture intent 放入 storage，并尝试打开 popup
async function queueCaptureIntent(intent: CaptureIntent) {
  try {
    await storePendingCapture(intent)
  } catch {
    setBadgeText(BADGE_FAILED)
    return
  }

  setBadgeText("")

  if (!(await openPopup())) {
    setBadgeText(BADGE_PENDING)
  }
}

export function handleContextMenuClick(
  info: ContextMenuClickInfo,
  tab?: ContextMenuTab
) {
  setBadgeText("")

  const intent = createCaptureIntent(info, tab)

  if (!intent) {
    setBadgeText(BADGE_FAILED)
    return
  }

  void queueCaptureIntent(intent)
}
