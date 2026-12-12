import { extensionStorage } from "~/lib/browser"
import {
  isCaptureIntent,
  PENDING_CAPTURE_INTENT_KEY,
  type CaptureIntent
} from "~/lib/messages"

export function storePendingCapture(intent: CaptureIntent) {
  return extensionStorage.set(PENDING_CAPTURE_INTENT_KEY, intent)
}

export async function takePendingCapture(): Promise<CaptureIntent | undefined> {
  const stored = await extensionStorage.get<unknown>(PENDING_CAPTURE_INTENT_KEY)

  if (stored === undefined) {
    return undefined
  }

  await extensionStorage.remove(PENDING_CAPTURE_INTENT_KEY)

  return isCaptureIntent(stored) ? stored : undefined
}
