// @ts-ignore
import "./assets/popup.css"

import type { CaptureErrorCode } from "@inspira/contracts"

import { PopupLink } from "~/components/popup-link"
import { RetryButton } from "~/components/retry-button"
import { useExtensionConfig } from "~/hooks/use-extension-config"
import { usePopupCapture } from "~/hooks/use-popup-capture"
import { MessageState } from "~/view/message-state"
import { SavedState } from "~/view/saved-state"
import { SavingState } from "~/view/saving-state"

const FAILURE_COPY: Record<CaptureErrorCode, string> = {
  UNAUTHENTICATED: "请先登录，再重新保存这一条。",
  INVALID_INPUT: "采集内容不完整，请回到原页面重新发起保存。",
  WORKSPACE_UNAVAILABLE: "目标工作区不可用，请在 Inspira 中检查。",
  SOURCE_UNAVAILABLE: "无法读取此页面或图片，请确认来源可访问后重新发起保存。",
  REQUEST_CONFLICT: "保存请求异常，请关闭插件后重新发起保存。",
  TEMPORARY_FAILURE: "暂时无法确认保存结果，重试可能重复保存。"
}

function Popup() {
  const configState = useExtensionConfig()
  const { state, retry } = usePopupCapture(configState.status === "ready")

  if (configState.status === "error") {
    return (
      <MessageState
        mark="failed"
        title="插件尚未配置"
        description={configState.description}
      />
    )
  }

  const { config } = configState

  switch (state.status) {
    case "preparing":
      return (
        <MessageState
          mark="plain"
          title="正在准备…"
          description="正在确认登录状态。"
        />
      )
    case "saving":
      return <SavingState />
    case "unauthorized":
      return (
        <MessageState
          mark="signin"
          title="无法保存到 Inspira"
          description={
            <>
              请先 <PopupLink href={config.landingUrl}>登录</PopupLink>
              ，再重新保存这一条。
            </>
          }
        />
      )
    case "saved":
      return (
        <SavedState
          inspirationId={state.inspirationId}
          landingUrl={config.landingUrl}
          onClose={() => window.close()}
        />
      )
    case "failed":
      return (
        <MessageState
          mark="failed"
          title="无法保存到 Inspira"
          description={FAILURE_COPY[state.code] ?? state.message}
          action={
            state.code === "TEMPORARY_FAILURE" ? (
              <RetryButton onClick={retry} />
            ) : state.code === "WORKSPACE_UNAVAILABLE" ? (
              <PopupLink href={config.landingUrl}>打开 Inspira</PopupLink>
            ) : state.code === "UNAUTHENTICATED" ? (
              <PopupLink href={config.landingUrl}>登录</PopupLink>
            ) : undefined
          }
        />
      )
  }
}

export default Popup
