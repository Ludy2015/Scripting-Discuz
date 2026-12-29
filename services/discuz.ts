import type {
  ContentBlock,
  ForumCategory,
  ThreadMainPost,
  ThreadSummary,
} from "../types/forum"

const STORAGE_CHARSET_KEY = "discuz_charset"
const STORAGE_COOKIE_KEY = "discuz_cookie"
const STORAGE_FETCH_MODE_KEY = "discuz_fetch_mode"
const STORAGE_CATEGORIES_KEY = "discuz_categories"
const STORAGE_CAT_MIGRATED_KEY = "discuz_categories_reset_v41"
const memoryStore = new Map<string, string>()

export type FetchMode = "webview" | "fetch"

/**
 * 默认预设分类
 */
export const PRESET_CATEGORIES: ForumCategory[] = [
  {
    id: "95",
    name: "综合讨论区",
    url: "https://www.sehuatang.net/forum.php?mod=forumdisplay&fid=95&mobile=2",
    icon: "folder.fill",
    group: "默认分组",
  },
]

export const CATEGORY_ICON_OPTIONS = [
  "folder.fill",
  "bubble.left.and.bubble.right.fill",
  "flame.fill",
  "star.fill",
  "photo.fill",
  "film.fill",
  "doc.text.fill",
  "sparkles",
  "heart.fill",
  "bookmark.fill",
  "globe",
  "tray.full.fill",
]

interface GlobalStorageLike {
  get?: <T = unknown>(key: string) => T | null | undefined
  set?: (key: string, value: unknown) => void
}

function getStorageValue(key: string): string {
  const storage = (globalThis as Record<string, unknown>).Storage as GlobalStorageLike | undefined
  if (storage && typeof storage.get === "function") {
    try {
      const value = storage.get<string>(key)
      if (typeof value === "string") return value
    } catch {
      // 忽略异常，回退内存
    }
  }
  return memoryStore.get(key) || ""
}

function setStorageValue(key: string, value: string): void {
  memoryStore.set(key, value)
  const storage = (globalThis as Record<string, unknown>).Storage as GlobalStorageLike | undefined
  if (storage && typeof storage.set === "function") {
    try {
      storage.set(key, value)
    } catch {
      // 忽略异常
    }
  }
}

export function getForumBaseUrl(): string {
  return "https://www.sehuatang.net"
}

export function getForumCharset(): "utf-8" | "gbk" {
  return getStorageValue(STORAGE_CHARSET_KEY) === "gbk" ? "gbk" : "utf-8"
}

export function setForumCharset(charset: "utf-8" | "gbk"): void {
  setStorageValue(STORAGE_CHARSET_KEY, charset)
}

export function getForumCookie(): string {
  return getStorageValue(STORAGE_COOKIE_KEY)
}

export function setForumCookie(cookie: string): void {
  setStorageValue(STORAGE_COOKIE_KEY, cookie.trim())
}

export function getFetchMode(): FetchMode {
  return getStorageValue(STORAGE_FETCH_MODE_KEY) === "fetch" ? "fetch" : "webview"
}

export function setFetchMode(mode: FetchMode): void {
  setStorageValue(STORAGE_FETCH_MODE_KEY, mode)
}

export function resetCategoriesToDefault(): ForumCategory[] {
  saveCategories(PRESET_CATEGORIES)
  return PRESET_CATEGORIES
}

export function getCategories(): ForumCategory[] {
  if (getStorageValue(STORAGE_CAT_MIGRATED_KEY) !== "1") {
    setStorageValue(STORAGE_CAT_MIGRATED_KEY, "1")
    saveCategories(PRESET_CATEGORIES)
    return PRESET_CATEGORIES
  }
  const raw = getStorageValue(STORAGE_CATEGORIES_KEY)
  if (!raw) return PRESET_CATEGORIES
  try {
    const parsed = JSON.parse(raw) as ForumCategory[]
    return Array.isArray(parsed) ? parsed : PRESET_CATEGORIES
  } catch {
    return PRESET_CATEGORIES
  }
}

export function saveCategories(list: ForumCategory[]): void {
  setStorageValue(STORAGE_CATEGORIES_KEY, JSON.stringify(list))
}

export function buildCategoryUrl(fid: string): string {
  return `${getForumBaseUrl()}/forum.php?mod=forumdisplay&fid=${encodeURIComponent(fid)}&mobile=2`
}

export function upsertCategory(params: {
  editingId?: string
  name: string
  fid: string
  icon?: string
  group?: string
}): ForumCategory[] {
  const name = params.name.trim()
  const fid = params.fid.trim()
  const icon = (params.icon || "folder.fill").trim()
  const group = (params.group || "").trim() || "默认分组"

  if (!name) throw new Error("请输入分类名称")
  if (!/^\d+$/.test(fid)) throw new Error("FID 必须是数字")

  const current = getCategories()
  const nextItem: ForumCategory = {
    id: fid,
    name,
    url: buildCategoryUrl(fid),
    icon,
    group,
  }

  let next: ForumCategory[]
  if (params.editingId) {
    next = current
      .filter((c) => c.id === params.editingId || c.id !== fid)
      .map((c) => (c.id === params.editingId ? nextItem : c))
  } else {
    const exists = current.some((c) => c.id === fid)
    next = exists
      ? current.map((c) => (c.id === fid ? nextItem : c))
      : [...current, nextItem]
  }

  saveCategories(next)
  return next
}

export function deleteCategory(id: string): ForumCategory[] {
  const next = getCategories().filter((c) => c.id !== id)
  saveCategories(next)
  return next
}

export function moveCategory(id: string, direction: "up" | "down"): ForumCategory[] {
  const list = [...getCategories()]
  const index = list.findIndex((c) => c.id === id)
  if (index < 0) return list
  const targetIndex = direction === "up" ? index - 1 : index + 1
  if (targetIndex < 0 || targetIndex >= list.length) return list
  const temp = list[index]
  list[index] = list[targetIndex]
  list[targetIndex] = temp
  saveCategories(list)
  return list
}

function extractGroupForums(containerHtml: string, groupName: string, seen: Set<string>): ForumCategory[] {
  const items: ForumCategory[] = []
  const linkRegex =
    /<a\b[^>]*href=["'][^"']*(?:forum\.php\?mod=forumdisplay&(?:amp;)?fid=|forum-)(\d+)(?:-\d+\.html)?[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = linkRegex.exec(containerHtml)) !== null) {
    const fid = match[1]
    const rawName = stripTags(match[2]).split("\n")[0]?.trim() || ""
    // 过滤纯数字、今日发帖数字角标或过短无意义文本
    if (!fid || !rawName || /^\d+$/.test(rawName) || seen.has(fid)) continue
    seen.add(fid)
    items.push({
      id: fid,
      name: rawName,
      url: buildCategoryUrl(fid),
      icon: "folder.fill",
      group: groupName,
    })
  }
  return items
}

/**
 * 从 forum.php 首页按分区/分组精准抓取版块名称与 fid，并同步到本地分类
 */
export async function syncGroupedCategoriesFromHome(): Promise<ForumCategory[]> {
  const baseUrl = getForumBaseUrl()
  const result: ForumCategory[] = []
  const seen = new Set<string>()

  // 1. 优先尝试触屏版 ?mobile=2 的分区结构
  let html = await fetchHtml(`${baseUrl}/forum.php?mobile=2`)
  const mobileGroupRegex = /<div\b[^>]*class=["'][^"']*\bsubforumshow\b[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<div\b[^>]*id=["']sub_forum_\d+["'][^>]*>([\s\S]*?)<\/div>/gi
  let mMatch: RegExpExecArray | null
  while ((mMatch = mobileGroupRegex.exec(html)) !== null) {
    const groupName = stripTags(mMatch[1]).replace(/\s+/g, " ").trim() || "默认分组"
    const subItems = extractGroupForums(mMatch[2], groupName, seen)
    result.push(...subItems)
  }

  // 2. 若触屏版未命中分区结构，回退抓取 PC 版 forum.php 的分区 <div class="bm bmw ...">
  if (result.length === 0) {
    html = await fetchHtml(`${baseUrl}/forum.php`)
    const pcGroupRegex = /<div\b[^>]*class=["'][^"']*\bbm\s+bmw\b[^"']*["'][^>]*>([\s\S]*?)<div\b[^>]*id=["']category_\d+["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi
    let pMatch: RegExpExecArray | null
    while ((pMatch = pcGroupRegex.exec(html)) !== null) {
      const titleMatch = pMatch[1].match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)
      const groupName = titleMatch ? stripTags(titleMatch[1]).trim() : "默认分组"
      // PC 版每个版块标题通常在 <dt> 或 <h2> 里，避免抓到最后回复帖子的链接
      const dtRegex = /<(?:dt|h2)\b[^>]*>([\s\S]*?)<\/(?:dt|h2)>/gi
      let dtMatch: RegExpExecArray | null
      const dtHtmlList: string[] = []
      while ((dtMatch = dtRegex.exec(pMatch[2])) !== null) {
        dtHtmlList.push(dtMatch[1])
      }
      const scope = dtHtmlList.length > 0 ? dtHtmlList.join("\n") : pMatch[2]
      const subItems = extractGroupForums(scope, groupName, seen)
      result.push(...subItems)
    }
  }

  if (result.length === 0) {
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
    const pageTitle = titleMatch ? stripTags(titleMatch[1]) : "未知标题"
    throw new Error(`未能按分组提取版块（页面标题: ${pageTitle}），请先点「网页认证」`)
  }

  saveCategories(result)
  return result
}

interface WebViewControllerLike {
  loadURL: (url: string) => Promise<boolean>
  evaluateJavaScript: <T = unknown>(script: string) => Promise<T | null | undefined>
  present: (options?: { fullscreen?: boolean; navigationTitle?: string }) => Promise<void>
  dispose: () => void
}

type WebViewControllerCtor = new () => WebViewControllerLike

function getWebViewControllerCtor(): WebViewControllerCtor | null {
  const ctor = (globalThis as Record<string, unknown>).WebViewController as
    | WebViewControllerCtor
    | undefined
  return typeof ctor === "function" ? ctor : null
}

/**
 * 打开内置 WebView 让用户完成年龄确认或登录（自动共享 Cookie 容器）
 */
export async function openAuthWebView(targetUrl?: string): Promise<string> {
  const Ctor = getWebViewControllerCtor()
  if (!Ctor) {
    throw new Error("当前运行环境不支持 WebViewController")
  }

  const url = targetUrl || PRESET_CATEGORIES[0].url
  const controller = new Ctor()
  try {
    await controller.loadURL(url)
    await controller.present({
      fullscreen: true,
      navigationTitle: "网页认证（完成后点关闭）",
    })
    const docCookie = await controller.evaluateJavaScript<string>("return document.cookie || ''")
    if (typeof docCookie === "string" && docCookie.trim()) {
      setForumCookie(docCookie.trim())
      return docCookie.trim()
    }
    return ""
  } finally {
    controller.dispose()
  }
}

async function fetchHtmlViaWebView(url: string): Promise<string> {
  const Ctor = getWebViewControllerCtor()
  if (!Ctor) {
    throw new Error("当前运行环境不支持 WebViewController，请在设置中切换为 fetch 模式")
  }

  const controller = new Ctor()
  try {
    const loaded = await controller.loadURL(url)
    if (!loaded) {
      throw new Error(`WebView 加载失败: ${url}`)
    }
    const html = await controller.evaluateJavaScript<string>(
      "return document.documentElement ? document.documentElement.outerHTML : ''"
    )
    if (!html) {
      throw new Error("WebView 未能读取页面 HTML")
    }
    return html
  } finally {
    controller.dispose()
  }
}

export async function fetchHtml(url: string): Promise<string> {
  if (getFetchMode() === "webview") {
    return await fetchHtmlViaWebView(url)
  }

  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    Referer: `${getForumBaseUrl()}/`,
  }
  const cookie = getForumCookie()
  if (cookie) headers.Cookie = cookie

  const response = await fetch(url, { headers })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`)
  }

  if (getForumCharset() === "gbk" && typeof TextDecoder !== "undefined") {
    const buffer = await response.arrayBuffer()
    return new TextDecoder("gbk").decode(buffer)
  }
  return await response.text()
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function getOrigin(url: string): string {
  const match = url.match(/^https?:\/\/[^/]+/i)
  return match ? match[0] : getForumBaseUrl()
}

function resolveUrl(rawUrl: string, origin: string): string {
  if (!rawUrl) return ""
  const clean = decodeHtmlEntities(rawUrl).trim()
  if (/^https?:\/\//i.test(clean)) return clean
  if (clean.startsWith("//")) return `https:${clean}`
  return clean.startsWith("/") ? `${origin}${clean}` : `${origin}/${clean}`
}

function extractTimeText(fragment: string): string {
  const text = stripTags(fragment)
  const match = text.match(
    /(?:\d{4}-\d{1,2}-\d{1,2}(?:\s+\d{1,2}:\d{2})?|\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}|(?:今天|昨天|前天)\s*\d{1,2}:\d{2}|\d+\s*(?:秒|分钟|小时|天)前|刚刚|半小时前)/
  )
  return match ? match[0] : ""
}

function extractBalancedTagInner(html: string, startTagRegex: RegExp, tagName: "div" | "td"): string {
  const match = startTagRegex.exec(html)
  if (!match) return ""
  const contentStart = match.index + match[0].length
  const tokenRegex = new RegExp(`<(\\/?)${tagName}\\b[^>]*>`, "gi")
  tokenRegex.lastIndex = contentStart

  let depth = 1
  let tagMatch: RegExpExecArray | null
  while ((tagMatch = tokenRegex.exec(html)) !== null) {
    depth += tagMatch[1] === "/" ? -1 : 1
    if (depth === 0) {
      return html.slice(contentStart, tagMatch.index)
    }
  }
  return html.slice(contentStart, Math.min(html.length, contentStart + 20000))
}

function appendPageToUrl(baseCategoryUrl: string, page: number): string {
  if (page <= 1) return baseCategoryUrl
  if (/([?&])page=\d+/i.test(baseCategoryUrl)) {
    return baseCategoryUrl.replace(/([?&])page=\d+/i, `$1page=${page}`)
  }
  if (/forum-(\d+)-\d+\.html/i.test(baseCategoryUrl)) {
    return baseCategoryUrl.replace(/forum-(\d+)-\d+\.html/i, `forum-$1-${page}.html`)
  }
  return `${baseCategoryUrl}${baseCategoryUrl.includes("?") ? "&" : "?"}page=${page}`
}

/**
 * 抓取分类帖子列表：只提取标题、作者、时间
 */
export async function fetchCategoryThreads(
  categoryUrl: string,
  page = 1
): Promise<{ threads: ThreadSummary[]; hasNextPage: boolean }> {
  const origin = getOrigin(categoryUrl)
  const targetUrl = appendPageToUrl(categoryUrl, page)
  const html = await fetchHtml(targetUrl)

  const listScope =
    extractBalancedTagInner(html, /<div\b[^>]*(?:class|id)=["'][^"']*\bthreadlist\b[^"']*["'][^>]*>/i, "div") ||
    html
      .replace(/<header[\s\S]*?<\/header>/gi, "")
      .replace(/<nav[\s\S]*?<\/nav>/gi, "")
      .replace(/<footer[\s\S]*?<\/footer>/gi, "")

  const threads: ThreadSummary[] = []
  const seen = new Set<string>()
  const hrefPattern =
    /href=["']([^"']*(?:forum\.php\?mod=viewthread&(?:amp;)?tid=|thread-)(\d+)(?:-\d+-\d+\.html)?[^"']*)["'][^>]*>([\s\S]*?)<\/a>/i

  // 1. 触屏版 <li> 列表项或 PC 版 <tbody id="normalthread_...">
  const itemRegex =
    /<(?:li\b[^>]*>|tbody\b[^>]*id=["'](?:normalthread|stickthread)_\d+["'][^>]*>)([\s\S]*?)<\/(?:li|tbody)>/gi
  let itemMatch: RegExpExecArray | null
  while ((itemMatch = itemRegex.exec(listScope)) !== null) {
    const block = itemMatch[1]
    const linkMatch = block.match(hrefPattern)
    if (!linkMatch) continue

    const tid = linkMatch[2]
    const title = stripTags(linkMatch[3]).replace(/\s+/g, " ").trim()
    if (!tid || !title || seen.has(tid) || /^\d+$/.test(title)) continue

    const byMatch = block.match(/<span\b[^>]*class=["'][^"']*\bby\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)
    const citeMatch = block.match(/<cite>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)
    const byText = byMatch ? stripTags(byMatch[1]) : ""
    const time = extractTimeText(block)
    let author = citeMatch ? stripTags(citeMatch[1]) : byText
    if (time && author.includes(time)) {
      author = author.replace(time, "").trim()
    }

    seen.add(tid)
    threads.push({
      tid,
      title,
      url: resolveUrl(linkMatch[1], origin),
      author: author || "匿名",
      time: time || "",
    })
  }

  // 2. 兜底：若列表非 <li> 结构（如 <div>/<tr> 卡片），直接提取帖子链接
  if (threads.length === 0) {
    const linkRegex = new RegExp(hrefPattern.source, "gi")
    let match: RegExpExecArray | null
    while ((match = linkRegex.exec(listScope)) !== null) {
      const tid = match[2]
      const title = stripTags(match[3]).replace(/\s+/g, " ").trim()
      if (!tid || !title || seen.has(tid) || /^\d+$/.test(title) || title.length < 2) continue
      seen.add(tid)
      threads.push({
        tid,
        title,
        url: resolveUrl(match[1], origin),
        author: "论坛用户",
        time: "",
      })
    }
  }

  if (threads.length === 0) {
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
    const pageTitle = titleMatch ? stripTags(titleMatch[1]) : "未知标题"
    throw new Error(`未提取到帖子列表（页面标题: ${pageTitle}，HTML长度: ${html.length}）`)
  }

  const hasNextPage =
    new RegExp(`page=${page + 1}\\b`, "i").test(html) ||
    new RegExp(`forum-\\d+-${page + 1}\\.html`, "i").test(html) ||
    /下一页/i.test(html)

  return { threads, hasNextPage }
}

/**
 * 将主楼正文 HTML 拆分为原生内容块，过滤表情图标等无关元素
 */
export function parseMainPostBlocks(html: string, origin: string): ContentBlock[] {
  const blocks: ContentBlock[] = []
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<i\b[^>]*class=["'][^"']*\bpstatus\b[^"']*["'][^>]*>[\s\S]*?<\/i>/gi, "")

  const tokenRegex =
    /(<blockquote[\s\S]*?<\/blockquote>|<pre[\s\S]*?<\/pre>|<img\b[^>]*>|<a\b[^>]*>[\s\S]*?<\/a>)/gi

  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      const text = stripTags(cleaned.slice(lastIndex, match.index))
      if (text) blocks.push({ type: "text", text })
    }

    const fragment = match[0]
    if (/^<blockquote/i.test(fragment)) {
      const text = stripTags(fragment)
      if (text) blocks.push({ type: "quote", text })
    } else if (/^<pre/i.test(fragment)) {
      const text = stripTags(fragment)
      if (text) blocks.push({ type: "code", text })
    } else if (/^<img/i.test(fragment)) {
      const pickAttr = (attr: string) => {
        const m = fragment.match(new RegExp(`\\b${attr}=["']([^"']+)["']`, "i"))
        return m?.[1] || ""
      }
      const candidates = [
        pickAttr("zoomfile"),
        pickAttr("file"),
        pickAttr("data-original"),
        pickAttr("src"),
      ].filter((u) => u && !/static\/image\/(?:smiley|common\/none|common\/loading)/i.test(u))
      const rawSrc = candidates[0] || ""
      const altMatch = fragment.match(/\balt=["']([^"']*)["']/i)
      if (rawSrc) {
        blocks.push({
          type: "image",
          url: resolveUrl(rawSrc, origin),
          alt: altMatch?.[1] || "",
        })
      }
    } else if (/^<a/i.test(fragment)) {
      const hrefMatch = fragment.match(/href=["']([^"']+)["']/i)
      const text = stripTags(fragment)
      if (hrefMatch?.[1] && text) {
        blocks.push({
          type: "link",
          text,
          url: resolveUrl(hrefMatch[1], origin),
        })
      } else if (text) {
        blocks.push({ type: "text", text })
      }
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < cleaned.length) {
    const tail = stripTags(cleaned.slice(lastIndex))
    if (tail) blocks.push({ type: "text", text: tail })
  }

  return blocks
}

/**
 * 抓取帖子主楼内容：只保留主楼正文和图片，忽略所有回帖
 */
export async function fetchThreadMainPost(
  threadUrl: string,
  tid: string,
  fallbackTitle: string
): Promise<ThreadMainPost> {
  const origin = getOrigin(threadUrl)
  const html = await fetchHtml(threadUrl)

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
  const pageTitle = titleMatch
    ? stripTags(titleMatch[1]).replace(/\s*-\s*Powered by Discuz!.*$/i, "")
    : fallbackTitle

  // 定位第一个楼层容器（主楼）
  const firstPostStart = html.search(
    /<div\b[^>]*(?:class=["'][^"']*\bplc\b[^"']*["']|id=["']post_\d+["'])[^>]*>/i
  )
  const scope = firstPostStart >= 0 ? html.slice(firstPostStart, firstPostStart + 40000) : html

  // 提取主楼正文容器，不回退整页 <body>
  const msgHtml =
    extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bmessage\b[^"']*["'][^>]*>/i, "div") ||
    extractBalancedTagInner(scope, /<div\b[^>]*id=["']postmessage_\d+["'][^>]*>/i, "div") ||
    extractBalancedTagInner(scope, /<td\b[^>]*class=["'][^"']*\bt_f\b[^"']*["'][^>]*>/i, "td") ||
    extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bt_fsz\b[^"']*["'][^>]*>/i, "div")

  if (!msgHtml) {
    throw new Error(`未找到主楼正文容器（页面标题: ${pageTitle}）`)
  }

  // 主楼附件图片/文件有时位于正文容器外的 <ul class="img_list"> / <ul class="attnm"> / <div class="pattl">
  const ulImgMatch = scope.match(/<ul\b[^>]*class=["'][^"']*\bimg_list\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)
  const ulAttMatch = scope.match(/<ul\b[^>]*class=["'][^"']*\battnm\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)
  const pattlHtml = extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bpattl\b[^"']*["'][^>]*>/i, "div")
  const attachImgHtml = [ulImgMatch?.[1] || "", ulAttMatch?.[1] || "", pattlHtml].filter(Boolean).join("\n")

  const combinedHtml = attachImgHtml ? `${msgHtml}\n${attachImgHtml}` : msgHtml
  const blocks = parseMainPostBlocks(combinedHtml, origin)

  const authorMatch =
    scope.match(/<a\b[^>]*class=["'][^"']*\bblue\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i) ||
    scope.match(/<div\b[^>]*class=["'][^"']*\bauthi\b[^"']*["'][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)

  return {
    tid,
    title: pageTitle || fallbackTitle,
    author: authorMatch ? stripTags(authorMatch[1]) || "楼主" : "楼主",
    time: extractTimeText(scope),
    blocks: blocks.length > 0 ? blocks : [{ type: "text", text: "主楼暂无文本或图片内容" }],
  }
}
