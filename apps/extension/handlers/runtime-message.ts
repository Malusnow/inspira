import { isExtensionRequest, type ExtensionResponse } from "~/lib/messages"
import { getAuthStatus } from "~/services/auth"
import { captureIntent, updateCaptureDetails } from "~services/worker-capture"

export async function handleRuntimeMessage(
  message: unknown
): Promise<ExtensionResponse> {
  if (!isExtensionRequest(message)) {
    return { ok: false, message: "Unsupported message." }
  }

  switch (message.type) {
    case "auth-status":
      return {
        ok: true,
        type: "auth-status",
        authStatus: await getAuthStatus()
      }

    case "capture-intent":
      return {
        ok: true,
        type: "capture-intent",
        outcome: await captureIntent(message.intent)
      }

    case "update-details":
      return {
        ok: true,
        type: "update-details",
        saved: await updateCaptureDetails(
          message.inspirationId,
          message.tags,
          message.note
        )
      }
  }
}
