import {
  CAPTURE_ERROR_CODES,
  type CaptureErrorCode,
  type CaptureRequestInput,
  type CaptureResult,
  type UpdateInspirationInput
} from "@inspira/contracts"
import { ConvexHttpClient } from "convex/browser"
import type { FunctionReference } from "convex/server"
import { ConvexError } from "convex/values"

import { getConvexToken } from "~/api/auth"
import { readExtensionConfig } from "~/lib/config"
import type { CaptureOutcome } from "~/lib/messages"

// Convex 参数要求可索引对象；从共享类型推导，避免手写重复字段。
type MutationArgs<T> = {
  [Key in keyof T]: T[Key]
}

let convexClient: ConvexHttpClient | undefined

function getConvexClient() {
  convexClient ??= new ConvexHttpClient(readExtensionConfig().convexUrl)

  return convexClient
}

const captureMutation = "captures:capture" as unknown as FunctionReference<
  "mutation",
  "public",
  MutationArgs<CaptureRequestInput>,
  CaptureResult
>

const managedCaptureAction =
  "captures:captureManaged" as unknown as FunctionReference<
    "action",
    "public",
    MutationArgs<CaptureRequestInput>,
    CaptureResult
  >

const updateDetailsMutation =
  "inspirations:update" as unknown as FunctionReference<
    "mutation",
    "public",
    MutationArgs<UpdateInspirationInput>,
    string
  >

function isCaptureErrorCode(value: string): value is CaptureErrorCode {
  return (CAPTURE_ERROR_CODES as readonly string[]).includes(value)
}

function toCaptureFailure(error: unknown): {
  code: CaptureErrorCode
  message: string
} {
  if (error instanceof ConvexError) {
    const data = error.data as { code?: unknown; message?: unknown } | undefined

    if (typeof data?.code === "string" && isCaptureErrorCode(data.code)) {
      return {
        code: data.code,
        message:
          typeof data.message === "string"
            ? data.message
            : "Capture was rejected."
      }
    }
  }

  return {
    code: "TEMPORARY_FAILURE",
    message: "Network is unavailable. Try again."
  }
}

export async function saveCapture(
  input: CaptureRequestInput
): Promise<CaptureOutcome> {
  let token: string | null

  try {
    token = await getConvexToken()
  } catch {
    return {
      status: "failed",
      code: "TEMPORARY_FAILURE",
      message: "Could not read the sign-in state. Try again."
    }
  }

  if (!token) {
    return { status: "unauthorized" }
  }

  const client = getConvexClient()
  client.setAuth(token)

  try {
    const result =
      input.kind === "page" || input.kind === "image"
        ? await client.action(managedCaptureAction, input)
        : await client.mutation(captureMutation, input)

    return {
      status: "saved",
      inspirationId: result.inspirationId,
      created: result.created
    }
  } catch (error) {
    return { status: "failed", ...toCaptureFailure(error) }
  }
}

export async function updateCaptureDetails(
  inspirationId: string,
  tags: string[],
  note: string | undefined
): Promise<boolean> {
  let token: string | null

  try {
    token = await getConvexToken()
  } catch {
    return false
  }

  if (!token) {
    return false
  }

  const client = getConvexClient()
  client.setAuth(token)

  try {
    await client.mutation(updateDetailsMutation, {
      id: inspirationId,
      tags,
      notes: note
    })

    return true
  } catch {
    return false
  }
}
