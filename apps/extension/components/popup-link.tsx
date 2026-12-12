import type { ReactNode } from "react"

import { openTab } from "~/lib/browser"

export function PopupLink({
  href,
  children,
  className
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a
      href={href}
      className={["popup-link", className].filter(Boolean).join(" ")}
      onClick={(event) => {
        event.preventDefault()
        void openTab(href)
      }}>
      {children}
    </a>
  )
}
