import type {
  ContentBlock,
  FavoriteThread,
  ForumCategory,
  ThreadMainPost,
  ThreadSummary,
} from "../types/forum"

const STORAGE_CHARSET_KEY = "discuz_charset"
const STORAGE_COOKIE_KEY = "discuz_cookie"
const STORAGE_FETCH_MODE_KEY = "discuz_fetch_mode"
const STORAGE_CATEGORIES_KEY = "discuz_categories"
const STORAGE_CAT_MIGRATED_KEY = "discuz_categories_preset_v091"
const STORAGE_FAVORITES_KEY = "discuz_favorites"
const memoryStore = new Map<string, string>()

export type FetchMode = "webview" | "fetch"

function presetItem(key: string, group: string, name: string, icon: string, fid = ""): ForumCategory {
  return {
    id: fid || key,
    fid,
    name,
    url: fid ? `https://www.sehuatang.net/forum.php?mod=forumdisplay&fid=${fid}&mobile=2` : "",
    icon,
    group,
  }
}

export const PRESET_CATEGORIES: ForumCategory[] = [
  // 原创BT电影
  presetItem("bt_gcyc", "原创BT电影", "国产原创", "film.fill", "2"),
  presetItem("bt_yzwmyc", "原创BT电影", "亚洲无码原创", "film.fill", "36"),
  presetItem("bt_yzymyc", "原创BT电影", "亚洲有码原创", "film.fill", "37"),
  presetItem("bt_gqzwzm", "原创BT电影", "高清中文字幕", "film.fill", "103"),
  presetItem("bt_sjxz", "原创BT电影", "三级写真", "film.fill", "107"),
  presetItem("bt_vr", "原创BT电影", "VR视频区", "film.fill", "160"),
  presetItem("bt_srym", "原创BT电影", "素人有码系列", "film.fill", "104"),
  presetItem("bt_omwm", "原创BT电影", "欧美无码", "film.fill", "38"),
  presetItem("bt_4k", "原创BT电影", "4K原版", "film.fill", "151"),
  presetItem("bt_hgzb", "原创BT电影", "韩国主播", "film.fill", "152"),
  presetItem("bt_dmyc", "原创BT电影", "动漫原创", "film.fill", "39"),

  // 在线视频区
  presetItem("ol_gczp", "在线视频区", "国产自拍", "play.rectangle.fill", "41"),
  presetItem("ol_zwzm", "在线视频区", "中文字幕", "play.rectangle.fill", "109"),
  presetItem("ol_rhwm", "在线视频区", "日韩无码", "play.rectangle.fill", "42"),
  presetItem("ol_rhym", "在线视频区", "日韩有码", "play.rectangle.fill", "43"),
  presetItem("ol_omfq", "在线视频区", "欧美风情", "play.rectangle.fill", "44"),
  presetItem("ol_ktdm", "在线视频区", "卡通动漫", "play.rectangle.fill", "45"),
  presetItem("ol_jqsj", "在线视频区", "剧情三级", "play.rectangle.fill", "46"),

  // 原档收藏
  presetItem("raw_ztzm", "原档收藏", "自提字幕区", "tray.full.fill", "145"),
  presetItem("raw_zyzm", "原档收藏", "自译字幕区", "tray.full.fill", "146"),
  presetItem("raw_zmfx", "原档收藏", "字幕分享区", "tray.full.fill", "121"),
  presetItem("raw_xzq", "原档收藏", "新作区", "tray.full.fill", "159"),

  // 色花图片
  presetItem("pic_yczp", "色花图片", "原创自拍区", "photo.fill", "155"),
  presetItem("pic_ztzp", "色花图片", "转帖自拍", "photo.fill", "125"),
  presetItem("pic_hrjp", "色花图片", "华人街拍区", "photo.fill", "50"),
  presetItem("pic_yzxa", "色花图片", "亚洲性爱", "photo.fill", "48"),
  presetItem("pic_omxa", "色花图片", "欧美性爱", "photo.fill", "49"),
  presetItem("pic_ktdm", "色花图片", "卡通动漫", "photo.fill", "117"),
  presetItem("pic_ttxz", "色花图片", "套图下载", "photo.fill", "165"),

  // 色花文学
  presetItem("lit_ycxs", "色花文学", "原创小说", "doc.text.fill", "154"),
  presetItem("lit_llrq", "色花文学", "乱伦人妻", "doc.text.fill", "135"),
  presetItem("lit_qcxy", "色花文学", "青春校园", "doc.text.fill", "137"),
  presetItem("lit_wxxh", "色花文学", "武侠虚幻", "doc.text.fill", "138"),
  presetItem("lit_jqds", "色花文学", "激情都市", "doc.text.fill", "136"),
  presetItem("lit_txtxs", "色花文学", "TXT小说下载", "doc.text.fill", "139"),

  // AI综合区
  presetItem("ai_dj", "AI综合区", "AI短剧", "sparkles", "172"),
  presetItem("ai_zq", "AI综合区", "AI专区", "sparkles", "166"),
  presetItem("ai_jl", "AI综合区", "AI交流", "sparkles", "174"),

  // 综合讨论区
  presetItem("gen_zhtl", "综合讨论区", "综合讨论区", "bubble.left.and.bubble.right.fill", "95"),
  presetItem("gen_wyyc", "综合讨论区", "网友原创区", "bubble.left.and.bubble.right.fill", "141"),
  presetItem("gen_ztjl", "综合讨论区", "转帖交流区", "bubble.left.and.bubble.right.fill", "142"),
  presetItem("gen_qpxs", "综合讨论区", "求片问答悬赏区", "bubble.left.and.bubble.right.fill", "143"),
  presetItem("gen_tsjy", "综合讨论区", "投诉建议区", "bubble.left.and.bubble.right.fill", "96"),
  presetItem("gen_jyss", "综合讨论区", "禁言申诉区", "bubble.left.and.bubble.right.fill", "150"),
  presetItem("gen_zycs", "综合讨论区", "资源出售区", "bubble.left.and.bubble.right.fill", "97"),
  presetItem("gen_tgyqm", "综合讨论区", "投稿送邀请码", "bubble.left.and.bubble.right.fill", "157"),
]

export const CATEGORY_ICON_OPTIONS = [
  "folder.fill",
  "bubble.left.and.bubble.right.fill",
  "flame.fill",
  "star.fill",
  "photo.fill",
  "film.fill",
  "play.rectangle.fill",
  "doc.text.fill",
  "sparkles",
  "heart.fill",
  "bookmark.fill",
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
    id: params.editingId || fid,
    fid,
    name,
    url: buildCategoryUrl(fid),
    icon,
    group,
  }

  let next: ForumCategory[]
  if (params.editingId) {
    next = current.map((c) => (c.id === params.editingId ? nextItem : c))
  } else {
    const exists = current.some((c) => c.fid === fid || c.id === fid)
    next = exists
      ? current.map((c) => (c.fid === fid || c.id === fid ? nextItem : c))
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

export function getFavorites(): FavoriteThread[] {
  const raw = getStorageValue(STORAGE_FAVORITES_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as FavoriteThread[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveFavorites(list: FavoriteThread[]): void {
  setStorageValue(STORAGE_FAVORITES_KEY, JSON.stringify(list))
}

export function isFavoriteThread(tid: string): boolean {
  return getFavorites().some((item) => item.tid === tid)
}

export function toggleFavoriteThread(item: Omit<FavoriteThread, "savedAt">): {
  favorites: FavoriteThread[]
  added: boolean
} {
  const current = getFavorites()
  const exists = current.some((f) => f.tid === item.tid)
  const next = exists
    ? current.filter((f) => f.tid !== item.tid)
    : [{ ...item, savedAt: Date.now() }, ...current]
  saveFavorites(next)
  return { favorites: next, added: !exists }
}

export function removeFavoriteThread(tid: string): FavoriteThread[] {
  const next = getFavorites().filter((f) => f.tid !== tid)
  saveFavorites(next)
  return next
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
  callAsyncJavaScript?: <T = unknown>(script: string, args?: Record<string, unknown>) => Promise<T>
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

async function fetchHtmlViaWebView(url: string, waitForVideo = false): Promise<string> {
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

    if (waitForVideo && typeof controller.callAsyncJavaScript === "function") {
      await controller
        .callAsyncJavaScript(
          `for (let i = 0; i < 8; i++) {
            const v = document.querySelector("video");
            const src = v?.getAttribute("src") || v?.currentSrc || v?.getAttribute("data-xl-video-src") || "";
            if (src && !src.startsWith("blob:")) break;
            await new Promise(r => setTimeout(r, 300));
          }
          return true;`,
          {}
        )
        .catch(() => {})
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

export async function fetchHtml(url: string, waitForVideo = false): Promise<string> {
  if (getFetchMode() === "webview") {
    return await fetchHtmlViaWebView(url, waitForVideo)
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

function isDurationOnly(text: string): boolean {
  return /^\d{1,2}:\d{2}(?::\d{2})?$/.test(text.trim())
}

function isNoiseLinkText(text: string): boolean {
  if (!text || /^\d+$/.test(text)) return true
  if (isDurationOnly(text)) return true
  return /^(?:New|Hot|置顶|精华|图片|附件|预览|播放|观看|查看|阅读)$/i.test(text)
}

function extractCoverFromHtml(fragment: string, origin: string): string {
  const imgs = fragment.match(/<img\b[^>]*>/gi) || []
  for (const imgTag of imgs) {
    const block = extractImageBlockFromTag(imgTag, origin)
    if (!block || block.type !== "image") continue
    if (/avatar|noavatar|online_|icon|arrow|logo/i.test(block.url)) continue
    return block.url
  }
  const bgMatch = fragment.match(/background(?:-image)?:\s*url\(\s*["']?([^"')]+)["']?\s*\)/i)
  if (bgMatch?.[1] && !/avatar|noavatar|online_|icon|arrow|logo|none\.gif/i.test(bgMatch[1])) {
    return resolveUrl(bgMatch[1], origin)
  }
  return ""
}

function extractThreadsFromScope(listScope: string, origin: string): ThreadSummary[] {
  const byTid = new Map<string, ThreadSummary & { score: number }>()
  const order: string[] = []
  const hrefPattern =
    /href=["']([^"']*(?:forum\.php\?mod=viewthread&(?:amp;)?tid=|thread-)(\d+)(?:-\d+-\d+\.html)?[^"']*)["']([^>]*)>([\s\S]*?)<\/a>/gi

  const upsertCandidate = (
    tid: string,
    href: string,
    attrs: string,
    rawAnchorInner: string,
    containerBlock?: string
  ) => {
    const rawText = stripTags(rawAnchorInner).replace(/\s+/g, " ").trim()
    const coverInAnchor = extractCoverFromHtml(rawAnchorInner, origin)
    const coverInBlock = containerBlock ? extractCoverFromHtml(containerBlock, origin) : ""
    const coverUrl = coverInAnchor || coverInBlock

    let duration = ""
    if (isDurationOnly(rawText)) {
      duration = rawText
    } else if (containerBlock) {
      const durMatch = stripTags(containerBlock).match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)
      if (durMatch) duration = durMatch[0]
    }

    const validTitle = isNoiseLinkText(rawText) ? "" : rawText
    let score = validTitle.length
    if (/\bxst\b/i.test(attrs)) score += 1000
    if (/<h[1-5]\b/i.test(rawAnchorInner)) score += 500

    let author = ""
    let time = ""
    if (containerBlock) {
      const byMatch = containerBlock.match(/<span\b[^>]*class=["'][^"']*\bby\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)
      const citeMatch = containerBlock.match(/<cite>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)
      const byText = byMatch ? stripTags(byMatch[1]) : ""
      time = extractTimeText(containerBlock)
      author = citeMatch ? stripTags(citeMatch[1]) : byText
      if (time && author.includes(time)) {
        author = author.replace(time, "").trim()
      }
    }

    const existing = byTid.get(tid)
    if (!existing) {
      order.push(tid)
      byTid.set(tid, {
        tid,
        title: validTitle,
        url: resolveUrl(href, origin),
        author: author || "论坛用户",
        time: time || "",
        coverUrl: coverUrl || undefined,
        duration: duration || undefined,
        score,
      })
    } else {
      if (score > existing.score && validTitle) {
        existing.title = validTitle
        existing.score = score
        existing.url = resolveUrl(href, origin)
      }
      if (!existing.coverUrl && coverUrl) existing.coverUrl = coverUrl
      if (!existing.duration && duration) existing.duration = duration
      if ((!existing.author || existing.author === "论坛用户") && author) existing.author = author
      if (!existing.time && time) existing.time = time
    }
  }

  // 1. 触屏版 <li> 列表项或 PC 版 <tbody id="normalthread_...">
  const itemRegex =
    /<(?:li\b[^>]*>|tbody\b[^>]*id=["'](?:normalthread|stickthread)_\d+["'][^>]*>)([\s\S]*?)<\/(?:li|tbody)>/gi
  let itemMatch: RegExpExecArray | null
  while ((itemMatch = itemRegex.exec(listScope)) !== null) {
    const block = itemMatch[1]
    hrefPattern.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = hrefPattern.exec(block)) !== null) {
      upsertCandidate(m[2], m[1], m[3] || "", m[4], block)
    }
  }

  // 2. 兜底：若列表非 <li> 结构（如 <div> 瀑布流卡片），按 tid 聚合所有帖子链接
  if (order.length === 0) {
    hrefPattern.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = hrefPattern.exec(listScope)) !== null) {
      // 取链接前后一小段上下文以提取封面图和时长
      const ctxStart = Math.max(0, m.index - 400)
      const ctxEnd = Math.min(listScope.length, m.index + m[0].length + 400)
      const ctxBlock = listScope.slice(ctxStart, ctxEnd)
      upsertCandidate(m[2], m[1], m[3] || "", m[4], ctxBlock)
    }
  }

  const threads: ThreadSummary[] = []
  for (const tid of order) {
    const item = byTid.get(tid)
    if (!item || !item.title) continue
    threads.push({
      tid: item.tid,
      title: item.title,
      url: item.url,
      author: item.author,
      time: item.time,
      coverUrl: item.coverUrl,
      duration: item.duration,
    })
  }
  return threads
}

function extractWaterfallThreads(html: string, origin: string): ThreadSummary[] {
  const wfMatch = html.match(/<ul\b[^>]*id=["']waterfall["'][^>]*>([\s\S]*?)<\/ul>/i)
  if (!wfMatch) return []

  const threads: ThreadSummary[] = []
  const seen = new Set<string>()
  const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi
  let liMatch: RegExpExecArray | null

  while ((liMatch = liRegex.exec(wfMatch[1])) !== null) {
    const block = liMatch[1]
    const linkMatch = block.match(
      /<a\b[^>]*href=["']([^"']*(?:forum\.php\?mod=viewthread&(?:amp;)?tid=|thread-)(\d+)(?:-\d+-\d+\.html)?[^"']*)["'][^>]*>/i
    )
    if (!linkMatch) continue

    const tid = linkMatch[2]
    if (!tid || seen.has(tid)) continue

    const h3Match = block.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)
    const aTitleMatch = block.match(/<a\b[^>]*\btitle=["']([^"']+)["'][^>]*>/i)
    const title = (h3Match ? stripTags(h3Match[1]) : "") || (aTitleMatch ? decodeHtmlEntities(aTitleMatch[1]).trim() : "")
    if (!title) continue

    const coverUrl = extractCoverFromHtml(block, origin)
    const vTimeMatch = block.match(/<div\b[^>]*class=["'][^"']*\bv-time\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)
    const duration = vTimeMatch ? stripTags(vTimeMatch[1]) : ""
    const time = extractTimeText(block)

    seen.add(tid)
    threads.push({
      tid,
      title: title.replace(/\s+/g, " ").trim(),
      url: resolveUrl(linkMatch[1], origin),
      author: "论坛用户",
      time,
      coverUrl: coverUrl || undefined,
      duration: duration || undefined,
    })
  }

  return threads
}

/**
 * 抓取分类帖子列表：在线视频区优先抓 PC 版 #waterfall 瀑布流（含封面与时长）
 */
export async function fetchCategoryThreads(
  categoryUrl: string,
  page = 1,
  preferDesktop = false
): Promise<{ threads: ThreadSummary[]; hasNextPage: boolean }> {
  const origin = getOrigin(categoryUrl)
  let targetUrl = appendPageToUrl(categoryUrl, page)
  if (preferDesktop && /[?&]mobile=2/i.test(targetUrl)) {
    targetUrl = targetUrl.replace(/([?&])mobile=2(&|$)/i, "$1").replace(/[?&]$/, "")
  }

  let html = await fetchHtml(targetUrl)

  const getListScope = (sourceHtml: string) =>
    extractBalancedTagInner(sourceHtml, /<div\b[^>]*(?:class|id)=["'][^"']*\bthreadlist\b[^"']*["'][^>]*>/i, "div") ||
    sourceHtml
      .replace(/<header[\s\S]*?<\/header>/gi, "")
      .replace(/<nav[\s\S]*?<\/nav>/gi, "")
      .replace(/<footer[\s\S]*?<\/footer>/gi, "")

  let threads = preferDesktop ? extractWaterfallThreads(html, origin) : []
  if (threads.length === 0) {
    threads = extractThreadsFromScope(getListScope(html), origin)
  }

  // 若触屏版提取条数过少，自动尝试去掉 mobile=2 抓 PC 版列表
  if (threads.length < 5 && /[?&]mobile=2/i.test(targetUrl)) {
    const pcUrl = targetUrl.replace(/([?&])mobile=2(&|$)/i, "$1").replace(/[?&]$/, "")
    try {
      const pcHtml = await fetchHtml(pcUrl)
      const pcThreads = extractWaterfallThreads(pcHtml, origin)
      const fallbackThreads = pcThreads.length > 0 ? pcThreads : extractThreadsFromScope(getListScope(pcHtml), origin)
      if (fallbackThreads.length > threads.length) {
        html = pcHtml
        threads = fallbackThreads
      }
    } catch {
      // 忽略回退异常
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

function extractImageBlockFromTag(imgTag: string, origin: string): ContentBlock | null {
  const pickAttr = (attr: string) => {
    const m = imgTag.match(new RegExp(`\\b${attr}=["']([^"']+)["']`, "i"))
    return m?.[1] || ""
  }
  const candidates = [
    pickAttr("zoomfile"),
    pickAttr("file"),
    pickAttr("data-original"),
    pickAttr("data-src"),
    pickAttr("lay-src"),
    pickAttr("data-echo"),
    pickAttr("src"),
  ].filter((u) => u && !/static\/image\/(?:smiley|common\/none|common\/loading)/i.test(u))
  const rawSrc = candidates[0] || ""
  if (!rawSrc) return null
  const altMatch = imgTag.match(/\balt=["']([^"']*)["']/i)
  return {
    type: "image",
    url: resolveUrl(rawSrc, origin),
    alt: altMatch?.[1] || "",
  }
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
    .replace(/<div\b[^>]*class=["'][^"']*\btip\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "")

  const tokenRegex =
    /(<blockquote[\s\S]*?<\/blockquote>|<pre[\s\S]*?<\/pre>|<img\b[^>]*>|<a\b[^>]*>[\s\S]*?<\/a>)/gi

  let lastIndex = 0
  let match: RegExpExecArray | null
  const seenImages = new Set<string>()
  const seenMagnets = new Set<string>()

  const pushMagnet = (magnetUrl: string) => {
    const clean = magnetUrl.trim()
    if (!clean || seenMagnets.has(clean)) return
    seenMagnets.add(clean)
    blocks.push({ type: "magnet", url: clean })
  }

  const pushPlainTextSegment = (segment: string) => {
    const trimmed = segment.trim()
    if (!trimmed) return
    const last = blocks[blocks.length - 1]
    if (last && last.type === "text") {
      last.text = `${last.text}\n\n${trimmed}`
    } else {
      blocks.push({ type: "text", text: trimmed })
    }
  }

  const pushCleanText = (raw: string) => {
    const text = raw
      .replace(/本帖最后由[\s\S]*?编辑/g, "")
      .replace(/(?:下载附件|保存到相册|点击文件名下载附件|上传)\s*/g, "")
      .replace(/\([\d.]+\s*[KMG]B,\s*下载次数:\s*\d+\)/gi, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
    if (!text) return

    // 自动拆分文本中的磁力链接
    const magnetRegex = /magnet:\?[^\s<>"'）)]+/gi
    let mLast = 0
    let mMatch: RegExpExecArray | null
    while ((mMatch = magnetRegex.exec(text)) !== null) {
      if (mMatch.index > mLast) {
        pushPlainTextSegment(text.slice(mLast, mMatch.index))
      }
      pushMagnet(mMatch[0])
      mLast = magnetRegex.lastIndex
    }
    if (mLast < text.length) {
      pushPlainTextSegment(text.slice(mLast))
    }
  }

  const pushImage = (imgBlock: ContentBlock | null) => {
    if (!imgBlock || imgBlock.type !== "image") return
    if (seenImages.has(imgBlock.url)) return
    seenImages.add(imgBlock.url)
    blocks.push(imgBlock)
  }

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      pushCleanText(stripTags(cleaned.slice(lastIndex, match.index)))
    }

    const fragment = match[0]
    if (/^<blockquote/i.test(fragment)) {
      const text = stripTags(fragment)
      if (text) blocks.push({ type: "quote", text })
    } else if (/^<pre/i.test(fragment)) {
      const text = stripTags(fragment)
      if (text) blocks.push({ type: "code", text })
    } else if (/^<img/i.test(fragment)) {
      pushImage(extractImageBlockFromTag(fragment, origin))
    } else if (/^<a/i.test(fragment)) {
      // 先提取 <a> 内部嵌套的 <img>（Discuz 常见点击查看大图格式）
      const nestedImgs = fragment.match(/<img\b[^>]*>/gi) || []
      for (const imgTag of nestedImgs) {
        pushImage(extractImageBlockFromTag(imgTag, origin))
      }

      const hrefMatch = fragment.match(/href=["']([^"']+)["']/i)
      const text = stripTags(fragment)
      const href = hrefMatch?.[1] || ""
      if (/^magnet:\?/i.test(href)) {
        pushMagnet(decodeHtmlEntities(href))
      } else {
        const isFileLink =
          /\.(?:txt|torrent|zip|rar|7z|pdf|mp4|mkv|exe|apk)(?:$|\?)/i.test(href) ||
          /\.(?:txt|torrent|zip|rar|7z|pdf|mp4|mkv|exe|apk)$/i.test(text) ||
          (/mod=attachment/i.test(href) && nestedImgs.length === 0)

        if (href && text && !/^javascript:/i.test(href) && (nestedImgs.length === 0 || isFileLink)) {
          blocks.push({
            type: "link",
            text,
            url: resolveUrl(href, origin),
          })
        } else if (text && nestedImgs.length === 0) {
          pushCleanText(text)
        }
      }
    }

    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < cleaned.length) {
    pushCleanText(stripTags(cleaned.slice(lastIndex)))
  }

  return blocks
}

function extractVideoUrlFromHtml(html: string, origin: string): string {
  const attrPatterns = [
    /<video\b[^>]*\bsrc=["']([^"']+)["']/i,
    /<video\b[^>]*\bdata-xl-video-src=["']([^"']+)["']/i,
    /<source\b[^>]*\bsrc=["']([^"']+)["']/i,
  ]
  for (const reg of attrPatterns) {
    const m = html.match(reg)
    const candidate = m?.[1]?.trim() || ""
    if (candidate && !candidate.startsWith("blob:")) {
      return resolveUrl(candidate, origin)
    }
  }
  const streamMatch = html.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i)
  return streamMatch ? decodeHtmlEntities(streamMatch[0]) : ""
}

function stripDPlayerAndAds(html: string): string {
  let result = html
  // 提取 video-box 里的 summary-content（视频简介）并剔除整个 dplayer 控件垃圾文本
  const summaryMatch = html.match(/<div\b[^>]*class=["'][^"']*\bsummary-content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)
  if (/<div\b[^>]*class=["'][^"']*\b(?:video-box|dplayer)\b/i.test(result)) {
    result = result
      .replace(/<div\b[^>]*id=["']a1["'][^>]*>[\s\S]*?<div\b[^>]*class=["'][^"']*\bsummary\b/i, '<div class="summary')
      .replace(/<div\b[^>]*class=["'][^"']*\bdplayer-controller\b[\s\S]*$/i, "")
      .replace(/<div\b[^>]*class=["'][^"']*\bsummary-title\b[^>]*>[\s\S]*?<\/div>/gi, "")
      .replace(/<div\b[^>]*style=["'][^"']*border:\s*1px\s+dashed\s+#fcc[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "")
    if (summaryMatch?.[1]) {
      const summaryText = stripTags(summaryMatch[1])
      return summaryText ? `<p>${summaryText}</p>` : ""
    }
  }
  return result
}

/**
 * 抓取帖子主楼内容：只保留主楼正文和图片，在线视频区额外提取播放直链并清理 DPlayer 控件
 */
export async function fetchThreadMainPost(
  threadUrl: string,
  tid: string,
  fallbackTitle: string,
  isVideo = false
): Promise<ThreadMainPost> {
  const origin = getOrigin(threadUrl)
  let html = await fetchHtml(threadUrl, isVideo)

  let videoUrl = isVideo ? extractVideoUrlFromHtml(html, origin) : ""
  // 若在线视频区当前链接未取到视频地址且带了 mobile=2，尝试抓 PC 原版页面获取 DPlayer 视频源
  if (isVideo && !videoUrl && /[?&]mobile=2/i.test(threadUrl)) {
    const pcUrl = threadUrl.replace(/([?&])mobile=2(&|$)/i, "$1").replace(/[?&]$/, "")
    const pcHtml = await fetchHtml(pcUrl, true)
    const pcVideo = extractVideoUrlFromHtml(pcHtml, origin)
    if (pcVideo) {
      html = pcHtml
      videoUrl = pcVideo
    }
  }

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
  const pageTitle = titleMatch
    ? stripTags(titleMatch[1]).replace(/\s*-\s*Powered by Discuz!.*$/i, "")
    : fallbackTitle

  // 定位第一个楼层容器（主楼）
  const firstPostStart = html.search(
    /<(?:div|table)\b[^>]*(?:class=["'][^"']*\b(?:plc|plhin)\b[^"']*["']|id=["'](?:post|pid)\d+["'])[^>]*>/i
  )
  const scope = firstPostStart >= 0 ? html.slice(firstPostStart, firstPostStart + 60000) : html

  // 提取主楼正文容器，不回退整页 <body>
  const msgHtml =
    extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bmessage\b[^"']*["'][^>]*>/i, "div") ||
    extractBalancedTagInner(scope, /<td\b[^>]*id=["']postmessage_\d+["'][^>]*>/i, "td") ||
    extractBalancedTagInner(scope, /<div\b[^>]*id=["']postmessage_\d+["'][^>]*>/i, "div") ||
    extractBalancedTagInner(scope, /<td\b[^>]*class=["'][^"']*\bt_f\b[^"']*["'][^>]*>/i, "td") ||
    extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bt_fsz\b[^"']*["'][^>]*>/i, "div")

  if (!msgHtml && !videoUrl) {
    throw new Error(`未找到主楼正文容器（页面标题: ${pageTitle}）`)
  }

  if (!videoUrl && msgHtml) {
    videoUrl = extractVideoUrlFromHtml(msgHtml, origin)
  }

  // 主楼附件图片/文件有时位于正文容器外的 <ul class="img_list"> / <ul class="attnm"> / <div class="pattl">
  const ulImgMatch = scope.match(/<ul\b[^>]*class=["'][^"']*\bimg_list\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)
  const ulAttMatch = scope.match(/<ul\b[^>]*class=["'][^"']*\battnm\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)
  const pattlHtml = extractBalancedTagInner(scope, /<div\b[^>]*class=["'][^"']*\bpattl\b[^"']*["'][^>]*>/i, "div")
  const attachImgHtml = [ulImgMatch?.[1] || "", ulAttMatch?.[1] || "", pattlHtml].filter(Boolean).join("\n")

  const cleanMsgHtml = isVideo || videoUrl ? stripDPlayerAndAds(msgHtml) : msgHtml
  const combinedHtml = attachImgHtml ? `${cleanMsgHtml}\n${attachImgHtml}` : cleanMsgHtml
  const blocks = combinedHtml ? parseMainPostBlocks(combinedHtml, origin) : []

  const authorMatch =
    scope.match(/<a\b[^>]*class=["'][^"']*\b(?:blue|xw1)\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i) ||
    scope.match(/<div\b[^>]*class=["'][^"']*\bauthi\b[^"']*["'][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)

  const timeTitleMatch = scope.match(/<em\b[^>]*id=["']authorposton\d+["'][^>]*>[\s\S]*?title=["']([^"']+)["']/i)
  const postTime = timeTitleMatch?.[1] || extractTimeText(scope)

  return {
    tid,
    title: pageTitle || fallbackTitle,
    author: authorMatch ? stripTags(authorMatch[1]) || "楼主" : "楼主",
    time: postTime,
    videoUrl: videoUrl || undefined,
    blocks:
      blocks.length > 0
        ? blocks
        : videoUrl
          ? []
          : [{ type: "text", text: "主楼暂无文本或图片内容" }],
  }
}
