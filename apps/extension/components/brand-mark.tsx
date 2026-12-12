import { useId } from "react"

import { COLORS } from "~/components/theme"

export type BrandMarkVariant = "brand" | "plain" | "signin" | "failed"

const MARK_SIZE = 26

export function BrandMark({
  variant = "brand"
}: {
  variant?: BrandMarkVariant
}) {
  const gradientId = `inspira-mark-${useId().replace(/:/g, "")}`
  const diamond =
    variant === "brand"
      ? { fill: `url(#${gradientId})` }
      : {
          fill: "none",
          stroke: COLORS.accent,
          strokeOpacity: 0.45,
          strokeWidth: 1.8
        }

  return (
    <svg
      width={MARK_SIZE}
      height={MARK_SIZE}
      viewBox="0 0 32 32"
      aria-hidden="true"
      style={{ flexShrink: 0 }}>
      {variant === "brand" ? (
        <defs>
          <linearGradient
            id={gradientId}
            x1="6"
            y1="4"
            x2="28"
            y2="30"
            gradientUnits="userSpaceOnUse">
            <stop stopColor="#8B7EF7" />
            <stop offset="1" stopColor="#6C63FF" />
          </linearGradient>
        </defs>
      ) : null}

      <rect
        x="7.5"
        y="7.5"
        width="17"
        height="17"
        rx="5"
        transform="rotate(45 16 16)"
        {...diamond}
      />

      {variant === "signin" ? (
        <circle
          cx="16"
          cy="16"
          r="2.4"
          fill={COLORS.accent}
          fillOpacity={0.55}
        />
      ) : null}

      {variant === "failed" ? (
        <path
          d="M12.5 12.5l7 7M19.5 12.5l-7 7"
          stroke={COLORS.accent}
          strokeOpacity={0.5}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  )
}
