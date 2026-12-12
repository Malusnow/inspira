/** 读取并校验插件构建配置。 */
const LANDING_URL_FALLBACK = "https://inspira.app"

export type ExtensionConfig = {
  clerkPublishableKey: string
  convexUrl: string
  landingUrl: string
  syncHost: string
}

export class MissingConfigError extends Error {
  readonly missingKeys: string[]

  constructor(missingKeys: string[]) {
    super(
      `Missing extension config: ${missingKeys.join(", ")}. ` +
        "Copy the values into .env.local (see apps/extension/README.md)."
    )
    this.name = "MissingConfigError"
    this.missingKeys = missingKeys
  }
}

function readEnv(value: string | undefined) {
  const trimmed = value?.trim()

  return trimmed ? trimmed : undefined
}

export function readExtensionConfig(): ExtensionConfig {
  const clerkPublishableKey = readEnv(
    process.env.PLASMO_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
  const convexUrl = readEnv(process.env.PLASMO_PUBLIC_CONVEX_URL)
  const syncHost = readEnv(process.env.PLASMO_PUBLIC_CLERK_SYNC_HOST)
  const missingKeys: string[] = []

  if (!clerkPublishableKey) {
    missingKeys.push("PLASMO_PUBLIC_CLERK_PUBLISHABLE_KEY")
  }

  if (!convexUrl) {
    missingKeys.push("PLASMO_PUBLIC_CONVEX_URL")
  }

  if (!syncHost) {
    missingKeys.push("PLASMO_PUBLIC_CLERK_SYNC_HOST")
  }

  if (missingKeys.length > 0) {
    throw new MissingConfigError(missingKeys)
  }

  return {
    clerkPublishableKey,
    convexUrl,
    syncHost,
    landingUrl:
      readEnv(process.env.PLASMO_PUBLIC_LANDING_URL) ?? LANDING_URL_FALLBACK
  }
}
