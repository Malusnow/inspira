import { createClerkClient } from "@clerk/chrome-extension/client"

import { readExtensionConfig } from "~/lib/config"

const CONVEX_JWT_TEMPLATE = "convex"

function createBackgroundClerkClient() {
  const config = readExtensionConfig()

  return createClerkClient({
    publishableKey: config.clerkPublishableKey,
    syncHost: config.syncHost,
    background: true
  })
}

type ClerkClient = Awaited<ReturnType<typeof createBackgroundClerkClient>>

let clerkClientPromise: Promise<ClerkClient> | undefined

function getClerkClient() {
  clerkClientPromise ??= createBackgroundClerkClient()

  return clerkClientPromise
}

async function getCurrentClerkClient() {
  const clerk = await getClerkClient()

  if (clerk.session) {
    return clerk
  }

  clerkClientPromise = createBackgroundClerkClient()

  return await clerkClientPromise
}

export async function hasActiveSession() {
  const clerk = await getCurrentClerkClient()

  return Boolean(clerk.session)
}

export async function getConvexToken() {
  const clerk = await getCurrentClerkClient()
  const token = await clerk.session?.getToken({
    template: CONVEX_JWT_TEMPLATE
  })

  return token ?? null
}
