import { COLORS, FONT_FAMILY } from "~/components/theme"

export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: "none",
        borderRadius: 9,
        fontFamily: FONT_FAMILY,
        fontSize: 13.5,
        fontWeight: 500,
        padding: "9px 18px",
        cursor: "pointer",
        background: COLORS.accent,
        color: "#FFFFFF"
      }}>
      重试
    </button>
  )
}
