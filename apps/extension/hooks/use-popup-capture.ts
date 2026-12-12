import { useCallback, useEffect, useRef, useState } from "react"

import type { CaptureIntent, CaptureOutcome } from "~/lib/messages"
import {
  getAuthStatus,
  resolveInitialCaptureIntent,
  submitCapture
} from "~/services/popup-capture"

export type PopupState =
  | { status: "preparing" }
  | { status: "saving" }
  | CaptureOutcome

export function usePopupCapture(enabled: boolean) {
  const [state, setState] = useState<PopupState>({ status: "preparing" })
  const attemptRef = useRef(0)
  const startedRef = useRef(false)
  const currentIntentRef = useRef<CaptureIntent | null>(null)

  const startCapture = useCallback(async (intent: CaptureIntent) => {
    currentIntentRef.current = intent
    const attempt = (attemptRef.current += 1)
    const isStale = () => attemptRef.current !== attempt
    const authStatus = await getAuthStatus()

    if (isStale()) {
      return
    }

    if (authStatus !== "authenticated") {
      setState({ status: "unauthorized" })
      return
    }

    setState({ status: "saving" })

    const outcome = await submitCapture(intent)

    if (!isStale()) {
      setState(outcome)
    }
  }, [])

  const runCapture = useCallback(async () => {
    setState({ status: "preparing" })

    try {
      const intent =
        currentIntentRef.current ?? (await resolveInitialCaptureIntent())
      await startCapture(intent)
    } catch {
      setState({
        status: "failed",
        code: "TEMPORARY_FAILURE",
        message: "无法读取待保存内容，请重试。"
      })
    }
  }, [startCapture])

  const retry = useCallback(() => {
    void runCapture()
  }, [runCapture])

  useEffect(() => {
    if (!enabled) {
      return
    }

    if (startedRef.current) {
      return
    }

    startedRef.current = true

    void runCapture()
  }, [enabled, runCapture])

  return { state, retry }
}
