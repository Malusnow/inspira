// 页面快照清洗

export type PageSnapshot = {
  title?: string
  description?: string
  html?: string
}

export async function readPageSnapshot(tabId: number): Promise<PageSnapshot> {
  const [injection] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const readMeta = (name: string) =>
        document
          .querySelector<HTMLMetaElement>(
            `meta[property="${name}"], meta[name="${name}"]`
          )
          ?.content?.trim() || undefined

      const clone = document.documentElement.cloneNode(true) as HTMLElement

      clone
        .querySelectorAll("script, iframe, object, embed")
        .forEach((node) => {
          node.remove()
        })
      clone.querySelectorAll("*").forEach((node) => {
        for (const attribute of Array.from(node.attributes)) {
          const name = attribute.name.toLowerCase()
          const value = attribute.value.trim().toLowerCase()

          if (
            name.startsWith("on") ||
            value.startsWith("javascript:") ||
            value.startsWith("data:text/html")
          ) {
            node.removeAttribute(attribute.name)
          }
        }
      })

      const base = document.baseURI
        ? `<base href="${document.baseURI.replace(/"/g, "&quot;")}">`
        : ""
      const snapshotStyle = `<style id="inspira-snapshot-viewport">
        html, body {
          margin: 0 !important;
          min-width: 1440px !important;
          width: 1440px !important;
          min-height: 900px !important;
          overflow: auto !important;
          background: white !important;
        }
      </style>`
      const html = `<!doctype html><html>${clone.innerHTML}</html>`

      return {
        title: document.title?.trim() || undefined,
        description: readMeta("og:description") ?? readMeta("description"),
        html: html.replace("<head>", `<head>${base}${snapshotStyle}`)
      }
    }
  })

  return (injection?.result as PageSnapshot | undefined) ?? {}
}
