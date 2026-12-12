import type { ReactNode } from "react"

import { COLORS, FONT_FAMILY, POPUP_WIDTH } from "~/components/theme"

export function PopupFrame({
  children,
  compact = false
}: {
  children: ReactNode
  compact?: boolean
}) {
  return (
    <div
      style={{
        width: POPUP_WIDTH,
        boxSizing: "border-box",
        padding: "19px 22px 20px",
        background: "#FFFFFF",
        color: COLORS.text,
        fontFamily: FONT_FAMILY,
        fontSize: 14,
        ...(compact
          ? { minHeight: 148, display: "flex", alignItems: "center" }
          : null)
      }}>
      <div style={{ width: "100%" }}>{children}</div>
    </div>
  )
}
