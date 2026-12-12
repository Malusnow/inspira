// Chrome APIs 适配层
export const extensionStorage = {
  async get<T>(key: string): Promise<T | undefined> {
    const result = await chrome.storage.session.get(key)

    return result[key] as T | undefined
  },

  async set(key: string, value: unknown) {
    await chrome.storage.session.set({ [key]: value })
  },

  async remove(key: string) {
    await chrome.storage.session.remove(key)
  }
}

export function sendRuntimeMessage<T>(message: unknown): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>
}

export function onRuntimeMessage(
  handler: (
    message: unknown,
    sender: chrome.runtime.MessageSender
  ) => Promise<unknown> | unknown
) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    Promise.resolve(handler(message, sender))
      .then(sendResponse)
      .catch((error: unknown) => {
        sendResponse({
          ok: false,
          message: error instanceof Error ? error.message : "Unknown error."
        })
      })

    // Keeps the message channel open for the async handler above.
    return true
  })
}

export const contextMenu = {
  create(properties: chrome.contextMenus.CreateProperties) {
    return new Promise<void>((resolve, reject) => {
      chrome.contextMenus.create(properties, () => {
        const error = chrome.runtime.lastError
        if (error) {
          reject(new Error(error.message))
        } else {
          resolve()
        }
      })
    })
  },

  removeAll() {
    return chrome.contextMenus.removeAll()
  },

  onClicked(
    handler: (
      info: chrome.contextMenus.OnClickData,
      tab?: chrome.tabs.Tab
    ) => void
  ) {
    chrome.contextMenus.onClicked.addListener(handler)
  }
}

export function onInstalled(handler: () => void | Promise<void>) {
  chrome.runtime.onInstalled.addListener(() => {
    void Promise.resolve()
      .then(handler)
      .catch(() => {
        console.error("插件菜单初始化失败。")
      })
  })
}

export async function openTab(url: string) {
  await chrome.tabs.create({ url })
}

export async function queryActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

  return tab
}

export function setBadgeText(text: string) {
  chrome.action.setBadgeText({ text })
}

/**
 * Opens the popup from the worker, which is how a context-menu capture surfaces
 * its result. Chrome only allows this from a user gesture and only in recent
 * versions, so callers fall back to a badge when this returns false.
 */
export async function openPopup(): Promise<boolean> {
  const action = chrome.action as unknown as {
    openPopup?: () => Promise<void>
  }

  if (typeof action.openPopup !== "function") {
    return false
  }

  try {
    await action.openPopup()

    return true
  } catch {
    return false
  }
}
