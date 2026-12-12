export function isCapturableUrl(url: string | undefined): url is string {
  if (!url) {
    return false
  }

  try {
    const { protocol } = new URL(url)

    return protocol === "http:" || protocol === "https:"
  } catch {
    return false
  }
}

export function toCapturableUrl(
  value: string | undefined,
  base: string | undefined
): string | undefined {
  if (!value) {
    return undefined
  }

  try {
    const resolved = base
      ? new URL(value, base).toString()
      : new URL(value).toString()

    return isCapturableUrl(resolved) ? resolved : undefined
  } catch {
    return undefined
  }
}
