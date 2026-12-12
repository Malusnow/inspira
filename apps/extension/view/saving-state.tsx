import { PopupFrame } from "~/components/popup-frame"
import { COLORS } from "~/components/theme"

export function SavingState() {
  return (
    <PopupFrame compact>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 19,
            height: 19,
            borderRadius: "50%",
            border: "1.8px solid rgba(108, 99, 255, 0.18)",
            borderTopColor: COLORS.accent,
            animation: "inspira-spin 0.7s linear infinite"
          }}
        />
        <span
          style={{ fontSize: 15.5, fontWeight: 500, color: COLORS.secondary }}>
          正在保存…
        </span>
      </div>
    </PopupFrame>
  )
}
