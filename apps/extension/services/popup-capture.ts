import {
  requestAuthStatus,
  requestCapture,
  requestCaptureDetails
} from "~/api/worker"
import { setBadgeText } from "~/lib/browser"
import {
  type AuthStatus,
  type CaptureIntent,
  type CaptureOutcome
} from "~/lib/messages"
import { takePendingCapture } from "~/services/pending-capture"

function workerUnavailable(message: string): CaptureOutcome {
  return {
    status: "failed",
    code: "TEMPORARY_FAILURE",
    message
  }
}

/** 查询 Worker 当前识别到的登录状态。 */
export async function getAuthStatus(): Promise<AuthStatus> {
  try {
    const response = await requestAuthStatus()

    return response.ok && response.type === "auth-status"
      ? response.authStatus
      : "unknown"
  } catch {
    return "unknown"
  }
}

/** 将采集意图提交给 Worker，并返回业务结果。 */
export async function submitCapture(
  intent: CaptureIntent
): Promise<CaptureOutcome> {
  try {
    const response = await requestCapture(intent)

    if (response.ok && response.type === "capture-intent") {
      return response.outcome
    }

    return workerUnavailable(
      response.ok === false ? response.message : "Unexpected worker response."
    )
  } catch {
    return workerUnavailable("无法连接后台保存服务。")
  }
}

/** 消费右键暂存意图；没有暂存项时采集当前网页。 */
export async function resolveInitialCaptureIntent(): Promise<CaptureIntent> {
  setBadgeText("")
  return (await takePendingCapture()) ?? { kind: "page" }
}

/** 更新已保存内容的标签和备注。 */
export async function updateCaptureDetails(
  inspirationId: string,
  tags: string[],
  note?: string
) {
  try {
    const response = await requestCaptureDetails(inspirationId, tags, note)

    return response.ok && response.type === "update-details" && response.saved
  } catch {
    return false
  }
}
