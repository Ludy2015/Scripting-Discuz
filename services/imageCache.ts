import { getForumBaseUrl, getForumCookie } from "./discuz"

const memoryImageCache = new Map<string, string>()

interface GlobalDataLike {
  fromArrayBuffer?: (buffer: ArrayBuffer) => unknown
  fromUint8Array?: (bytes: Uint8Array) => unknown
}

interface GlobalFileManagerLike {
  temporaryDirectory?: string
  existsSync?: (path: string) => boolean
  writeAsData?: (path: string, data: unknown) => Promise<void>
}

function hashUrl(url: string): string {
  let hash = 0
  for (let i = 0; i < url.length; i += 1) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0
  }
  return Math.abs(hash).toString(36)
}

function guessExtension(url: string, contentType: string | null): string {
  if (contentType?.includes("png")) return "png"
  if (contentType?.includes("gif")) return "gif"
  if (contentType?.includes("webp")) return "webp"
  if (contentType?.includes("jpeg") || contentType?.includes("jpg")) return "jpg"
  const match = url.match(/\.(png|jpe?g|gif|webp)(?:$|\?)/i)
  return match ? match[1].toLowerCase() : "jpg"
}

/**
 * 下载远程图片（附带 Referer / Cookie 防盗链头）并缓存到 Scripting 临时目录
 */
export async function downloadImageToTemp(url: string): Promise<string> {
  const cached = memoryImageCache.get(url)
  const fm = (globalThis as Record<string, unknown>).FileManager as GlobalFileManagerLike | undefined
  if (cached && fm?.existsSync?.(cached)) {
    return cached
  }

  const dataApi = (globalThis as Record<string, unknown>).Data as GlobalDataLike | undefined
  if (!fm?.temporaryDirectory || typeof fm.writeAsData !== "function" || !dataApi) {
    throw new Error("当前环境不支持 FileManager/Data 图片缓存")
  }

  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  }
  const baseUrl = getForumBaseUrl()
  const baseHost = baseUrl.replace(/^https?:\/\//i, "").split("/")[0].toLowerCase()
  const targetHost = url.replace(/^https?:\/\//i, "").split("/")[0].toLowerCase()
  if (baseUrl) headers.Referer = `${baseUrl}/`
  const cookie = getForumCookie()
  if (cookie && baseHost && targetHost === baseHost) {
    headers.Cookie = cookie
  }

  let rawData: unknown = null
  let ext = guessExtension(url, null)
  let lastError = ""

  try {
    const response = await fetch(url, { headers })
    if (!response.ok) {
      lastError = `HTTP ${response.status}`
    } else {
      const ct = response.headers.get("content-type") || ""
      if (ct.includes("text/html")) {
        lastError = "返回了 HTML 非图片"
      } else {
        const buffer = await response.arrayBuffer()
        rawData =
          typeof dataApi.fromArrayBuffer === "function"
            ? dataApi.fromArrayBuffer(buffer)
            : typeof dataApi.fromUint8Array === "function"
              ? dataApi.fromUint8Array(new Uint8Array(buffer))
              : null
        ext = guessExtension(url, ct)
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err)
  }

  // 若 fetch 失败（如需要 HttpOnly Cookie / 同源防盗链），尝试通过 WebView 会话下载
  if (!rawData) {
    const wv = await downloadViaWebView(
      normalizeDownloadUrl(url),
      dataApi as GlobalDataLike & { fromBase64String?: (b64: string) => unknown }
    )
    if (wv?.rawData) {
      rawData = wv.rawData
    }
  }

  if (!rawData) {
    throw new Error(lastError || "无法下载图片数据")
  }

  const dir = fm.temporaryDirectory.replace(/\/+$/, "")
  const filePath = `${dir}/discuz_img_${hashUrl(url)}.${ext}`

  await fm.writeAsData(filePath, rawData)
  memoryImageCache.set(url, filePath)
  return filePath
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|\r\n]+/g, "_").trim()
}

function extractFileNameFromDisposition(header: string | null): string {
  if (!header) return ""
  const utf8Match = header.match(/filename\*=UTF-8''([^;\r\n]+)/i)
  if (utf8Match?.[1]) {
    try {
      return sanitizeFileName(decodeURIComponent(utf8Match[1]))
    } catch {
      return sanitizeFileName(utf8Match[1])
    }
  }
  const normalMatch = header.match(/filename=["']?([^"';\r\n]+)["']?/i)
  return normalMatch?.[1] ? sanitizeFileName(normalMatch[1]) : ""
}

function guessAttachmentName(url: string, suggestedName?: string, disposition?: string | null): string {
  const fromHeader = extractFileNameFromDisposition(disposition || null)
  if (fromHeader) return fromHeader
  if (suggestedName) {
    const clean = sanitizeFileName(suggestedName)
    if (/\.[a-z0-9]{1,8}$/i.test(clean)) return clean
  }
  const urlPath = url.split("?")[0]
  const rawLastSeg = urlPath.split("/").pop() || ""
  let lastSeg = rawLastSeg
  try {
    lastSeg = decodeURIComponent(rawLastSeg)
  } catch {
    lastSeg = rawLastSeg
  }
  if (/\.[a-z0-9]{1,8}$/i.test(lastSeg)) {
    return sanitizeFileName(lastSeg)
  }
  const fallbackBase = suggestedName ? sanitizeFileName(suggestedName) : `attachment_${hashUrl(url)}`
  return `${fallbackBase}.bin`
}

interface WebViewDownloadController {
  loadURL: (url: string) => Promise<boolean>
  callAsyncJavaScript: <T = unknown>(script: string, args?: Record<string, unknown>) => Promise<T>
  present: (options?: { fullscreen?: boolean; navigationTitle?: string }) => Promise<void>
  dispose: () => void
}

function normalizeDownloadUrl(rawUrl: string): string {
  const baseUrl = getForumBaseUrl()
  if (/^http:\/\//i.test(rawUrl) && baseUrl.startsWith("https://")) {
    const baseHost = baseUrl.replace(/^https?:\/\//i, "").split("/")[0]
    if (rawUrl.toLowerCase().includes(baseHost.toLowerCase())) {
      return rawUrl.replace(/^http:\/\//i, "https://")
    }
  }
  return rawUrl
}

async function downloadViaWebView(
  url: string,
  dataApi: GlobalDataLike & { fromBase64String?: (b64: string) => unknown }
): Promise<{ rawData: unknown; disposition: string | null } | null> {
  const Ctor = (globalThis as Record<string, unknown>).WebViewController as
    | (new () => WebViewDownloadController)
    | undefined
  if (typeof Ctor !== "function" || typeof dataApi.fromBase64String !== "function") {
    return null
  }

  const baseUrl = getForumBaseUrl()
  const controller = new Ctor()
  try {
    await controller.loadURL(`${baseUrl}/forum.php`)
    const result = await controller.callAsyncJavaScript<{
      ok: boolean
      status: number
      base64?: string
      disposition?: string | null
      contentType?: string
    }>(
      `const res = await fetch(targetUrl, { credentials: "include" });
      if (!res.ok) return { ok: false, status: res.status };
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("text/html")) return { ok: false, status: res.status, contentType: ct };
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
      }
      return {
        ok: true,
        status: res.status,
        base64: btoa(bin),
        disposition: res.headers.get("content-disposition")
      };`,
      { targetUrl: url }
    )

    if (!result?.ok || !result.base64) {
      return null
    }
    const rawData = dataApi.fromBase64String(result.base64)
    if (!rawData) return null
    return { rawData, disposition: result.disposition || null }
  } catch {
    return null
  } finally {
    controller.dispose()
  }
}

export async function openAttachmentInBrowser(url: string, title?: string): Promise<void> {
  const target = normalizeDownloadUrl(url)
  const Ctor = (globalThis as Record<string, unknown>).WebViewController as
    | (new () => WebViewDownloadController)
    | undefined
  if (typeof Ctor === "function") {
    const controller = new Ctor()
    try {
      await controller.loadURL(target)
      await controller.present({
        fullscreen: true,
        navigationTitle: title || "文件下载",
      })
      return
    } finally {
      controller.dispose()
    }
  }
  const safari = (globalThis as Record<string, unknown>).Safari as
    | { present?: (u: string) => Promise<void> }
    | undefined
  if (safari && typeof safari.present === "function") {
    await safari.present(target)
    return
  }
  throw new Error("无法打开内置浏览器")
}

/**
 * 下载帖子附件/文件：优先原生 fetch，再试 WebView 同源下载；跨域/网盘页返回 openedInBrowser
 */
export async function downloadAttachmentToTemp(
  rawUrl: string,
  suggestedName?: string
): Promise<{ filePath?: string; openedInBrowser?: boolean }> {
  const url = normalizeDownloadUrl(rawUrl)
  const fm = (globalThis as Record<string, unknown>).FileManager as GlobalFileManagerLike | undefined
  const dataApi = (globalThis as Record<string, unknown>).Data as
    | (GlobalDataLike & { fromBase64String?: (b64: string) => unknown })
    | undefined

  if (!fm?.temporaryDirectory || typeof fm.writeAsData !== "function" || !dataApi) {
    throw new Error("当前环境不支持 FileManager/Data 文件写入")
  }

  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  }
  const baseUrl = getForumBaseUrl()
  const baseHost = baseUrl.replace(/^https?:\/\//i, "").split("/")[0].toLowerCase()
  const targetHost = url.replace(/^https?:\/\//i, "").split("/")[0].toLowerCase()
  if (baseUrl) headers.Referer = `${baseUrl}/`
  const cookie = getForumCookie()
  if (cookie && baseHost && targetHost === baseHost) {
    headers.Cookie = cookie
  }

  let rawData: unknown = null
  let disposition: string | null = null

  try {
    const response = await fetch(url, { headers })
    const contentType = response.headers.get("content-type") || ""
    if (response.ok && !contentType.includes("text/html")) {
      const buffer = await response.arrayBuffer()
      rawData =
        typeof dataApi.fromArrayBuffer === "function"
          ? dataApi.fromArrayBuffer(buffer)
          : typeof dataApi.fromUint8Array === "function"
            ? dataApi.fromUint8Array(new Uint8Array(buffer))
            : null
      disposition = response.headers.get("content-disposition")
    }
  } catch {
    // 忽略 fetch 失败，尝试 WebView 或浏览器接管
  }

  if (!rawData) {
    const wvResult = await downloadViaWebView(url, dataApi)
    if (wvResult) {
      rawData = wvResult.rawData
      disposition = wvResult.disposition
    }
  }

  if (!rawData) {
    await openAttachmentInBrowser(url, suggestedName)
    return { openedInBrowser: true }
  }

  const fileName = guessAttachmentName(url, suggestedName, disposition)
  const dir = fm.temporaryDirectory.replace(/\/+$/, "")
  const filePath = `${dir}/${fileName}`
  await fm.writeAsData(filePath, rawData)
  return { filePath }
}
