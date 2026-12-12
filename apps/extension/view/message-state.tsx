import { type ReactNode } from "react"

import { BrandMark, type BrandMarkVariant } from "~/components/brand-mark"
import { PopupFrame } from "~/components/popup-frame"
import { COLORS } from "~/components/theme"

export function MessageState({
  mark,
  title,
  description,
  action
}: {
  mark: BrandMarkVariant
  title: string
  description: ReactNode
  action?: ReactNode
}) {
  return (
    <PopupFrame compact>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <BrandMark variant={mark} />
        <div style={{ paddingTop: 1 }}>
          <div
            style={{
              fontSize: 15.5,
              fontWeight: 600,
              letterSpacing: "-0.2px",
              marginBottom: 5
            }}>
            {title}
          </div>
          <div
            style={{
              fontSize: 13.5,
              lineHeight: 1.65,
              color: COLORS.secondary
            }}>
            {description}
          </div>
          {action ? <div style={{ marginTop: 13 }}>{action}</div> : null}
        </div>
      </div>
    </PopupFrame>
  )
}
