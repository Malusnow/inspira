import { useMemo } from "react"

import {
  MissingConfigError,
  readExtensionConfig,
  type ExtensionConfig
} from "~/lib/config"

export type ExtensionConfigState =
  | { status: "ready"; config: ExtensionConfig }
  | { status: "error"; description: string }

export function useExtensionConfig(): ExtensionConfigState {
  return useMemo(() => {
    try {
      return { status: "ready", config: readExtensionConfig() }
    } catch (error) {
      if (error instanceof MissingConfigError) {
        return {
          status: "error",
          description: `缺少 ${error.missingKeys.join("、")}，请先按 README 写入 .env.local。`
        }
      }

      throw error
    }
  }, [])
}
