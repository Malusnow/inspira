import { sendRuntimeMessage } from "~/lib/browser"
import type { CaptureIntent, ExtensionRequest } from "~/lib/messages"
import { isExtensionResponse } from "~/lib/messages"

async function sendWorkerRequest(request: ExtensionRequest) {
  const response = await sendRuntimeMessage<unknown>(request)

  if (!isExtensionResponse(response)) {
    throw new Error("Invalid worker response.")
  }

  return response
}

export function requestAuthStatus() {
  return sendWorkerRequest({ type: "auth-status" })
}

export function requestCapture(intent: CaptureIntent) {
  return sendWorkerRequest({ type: "capture-intent", intent })
}

export function requestCaptureDetails(
  inspirationId: string,
  tags: string[],
  note?: string
) {
  return sendWorkerRequest({
    type: "update-details",
    inspirationId,
    tags,
    note
  })
}
