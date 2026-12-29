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
  if (baseUrl) headers.Referer = `${baseUrl}/`
  const cookie = getForumCookie()
  if (cookie) headers.Cookie = cookie

  const response = await fetch(url, { headers })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  const buffer = await response.arrayBuffer()
  const rawData =
    typeof dataApi.fromArrayBuffer === "function"
      ? dataApi.fromArrayBuffer(buffer)
      : typeof dataApi.fromUint8Array === "function"
        ? dataApi.fromUint8Array(new Uint8Array(buffer))
        : null

  if (!rawData) {
    throw new Error("无法将图片二进制转换为 Scripting Data")
  }

  const ext = guessExtension(url, response.headers.get("content-type"))
  const dir = fm.temporaryDirectory.replace(/\/+$/, "")
  const filePath = `${dir}/discuz_img_${hashUrl(url)}.${ext}`

  await fm.writeAsData(filePath, rawData)
  memoryImageCache.set(url, filePath)
  return filePath
}
