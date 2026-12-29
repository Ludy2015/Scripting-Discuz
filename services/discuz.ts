import type {
  ContentBlock,
  ForumSection,
  ThreadDetail,
  ThreadSummary,
} from "../types/forum"

const STORAGE_BASE_URL_KEY = "discuz_base_url"
const STORAGE_CHARSET_KEY = "discuz_charset"
const STORAGE_COOKIE_KEY = "discuz_cookie"
const STORAGE_FETCH_MODE_KEY = "discuz_fetch_mode"
const memoryStore = new Map<string, string>()

export type FetchMode = "webview" | "fetch"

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
      // 忽略异常，回退到内存存储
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
      // 忽略持久化异常
    }
  }
}

export function getForumBaseUrl(): string {
  return getStorageValue(STORAGE_BASE_URL_KEY)
}

export function setForumBaseUrl(url: string): void {
  const normalized = url
    .trim()
    .replace(/\/forum\.php(\?.*)?$/i, "")
    .replace(/\/+$/, "")
  setStorageValue(STORAGE_BASE_URL_KEY, normalized)
}

export function getForumCharset(): "utf-8" | "gbk" {
  const saved = getStorageValue(STORAGE_CHARSET_KEY)
  return saved === "gbk" ? "gbk" : "utf-8"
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
  const saved = getStorageValue(STORAGE_FETCH_MODE_KEY)
  return saved === "fetch" ? "fetch" : "webview"
}

export function setFetchMode(mode: FetchMode): void {
  setStorageValue(STORAGE_FETCH_MODE_KEY, mode)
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
 * 打开内置 WebView 让用户完成年龄确认/登录，共享持久化 Cookie 容器
 */
export async function openAuthWebView(): Promise<string> {
  const baseUrl = getForumBaseUrl()
  if (!baseUrl) {
    throw new Error("请先在设置中填写论坛地址")
  }
  const Ctor = getWebViewControllerCtor()
  if (!Ctor) {
    throw new Error("当前运行环境不支持 WebViewController")
  }

  const controller = new Ctor()
  try {
    await controller.loadURL(`${baseUrl}/forum.php`)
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
    throw new Error("当前运行环境不支持 WebViewController，请在设置中关闭 WebView 模式")
  }

  const controller = new Ctor()
  try {
    const loaded = await controller.loadURL(url)
    if (!loaded) {
      throw new Error(`WebView 加载页面失败: ${url}`)
    }
    const html = await controller.evaluateJavaScript<string>(
      "return document.documentElement ? document.documentElement.outerHTML : ''"
    )
    if (!html) {
      throw new Error("WebView 未能提取到页面 HTML")
    }
    return html
  } finally {
    controller.dispose()
  }
}

/**
 * 抓取页面 HTML：默认使用 WebViewController（自动共享全部 Cookie），可选回退 fetch 模式
 */
export async function fetchHtml(url: string): Promise<string> {
  if (getFetchMode() === "webview") {
    return await fetchHtmlViaWebView(url)
  }

  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  }
  const baseUrl = getForumBaseUrl()
  if (baseUrl) headers.Referer = `${baseUrl}/`
  const cookie = getForumCookie()
  if (cookie) headers.Cookie = cookie

  const response = await fetch(url, { headers })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`)
  }

  const charset = getForumCharset()
  if (charset === "gbk" && typeof TextDecoder !== "undefined") {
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
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function resolveUrl(rawUrl: string, baseUrl: string): string {
  if (!rawUrl) return ""
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl
  if (rawUrl.startsWith("//")) return `https:${rawUrl}`
  if (!baseUrl) return rawUrl
  return rawUrl.startsWith("/") ? `${baseUrl}${rawUrl}` : `${baseUrl}/${rawUrl}`
}

/**
 * 将 Discuz 帖子正文 HTML 拆分为可原生渲染的节点块
 * shortcut: 基于正则拆分常见标签，复杂嵌套表格或自定义 BBCode 需按目标站点规则补充
 */
export function parseHtmlToBlocks(html: string, baseUrl = ""): ContentBlock[] {
  const blocks: ContentBlock[] = []
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")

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
      const srcMatch = fragment.match(/(?:file|zoomfile|data-original|src)=["']([^"']+)["']/i)
      const altMatch = fragment.match(/alt=["']([^"']*)["']/i)
      if (srcMatch?.[1]) {
        blocks.push({
          type: "image",
          url: resolveUrl(srcMatch[1], baseUrl),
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
          url: resolveUrl(hrefMatch[1], baseUrl),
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

const DEMO_FORUMS: ForumSection[] = [
  { fid: "2", name: "综合讨论区", description: "未配置论坛地址时展示演示数据", todayPosts: "12" },
  { fid: "36", name: "技术交流", description: "Scripting 原生渲染与 Discuz 解析测试", todayPosts: "5" },
]

const DEMO_THREADS: Record<string, ThreadSummary[]> = {
  "2": [
    { tid: "1001", title: "【演示】Discuz HTML 原生渲染效果预览", author: "Admin", replies: "2", lastPostTime: "刚刚" },
    { tid: "1002", title: "【演示】如何配置目标论坛 URL 与编码", author: "System", replies: "1", lastPostTime: "10 分钟前" },
  ],
  "36": [
    { tid: "2001", title: "【演示】触屏版 (?mobile=2) 解析规则说明", author: "Dev", replies: "1", lastPostTime: "1 小时前" },
  ],
}

function extractForumsFromHtml(html: string): ForumSection[] {
  const forums: ForumSection[] = []
  const forumRegex =
    /href=["'][^"']*(?:forum\.php\?mod=forumdisplay&(?:amp;)?fid=|forum-)(\d+)(?:-\d+\.html)?[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi
  const seen = new Set<string>()

  let match: RegExpExecArray | null
  while ((match = forumRegex.exec(html)) !== null) {
    const fid = match[1]
    const name = stripTags(match[2]).split("\n")[0]?.trim() || ""
    if (!fid || !name || seen.has(fid)) continue
    seen.add(fid)
    forums.push({ fid, name })
  }
  return forums
}

export async function fetchForums(): Promise<{ forums: ForumSection[]; isDemo: boolean }> {
  const baseUrl = getForumBaseUrl()
  if (!baseUrl) {
    return { forums: DEMO_FORUMS, isDemo: true }
  }

  let html = await fetchHtml(`${baseUrl}/forum.php?mobile=2`)
  let forums = extractForumsFromHtml(html)

  // 若触屏版未解析出版块，自动回退抓取默认首页
  if (forums.length === 0) {
    html = await fetchHtml(`${baseUrl}/forum.php`)
    forums = extractForumsFromHtml(html)
  }

  if (forums.length === 0) {
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
    const pageTitle = titleMatch ? stripTags(titleMatch[1]) : "未知标题"
    throw new Error(`未解析出版块（页面标题: ${pageTitle}），请先点「网页认证」完成确认/登录`)
  }

  return { forums, isDemo: false }
}

export async function fetchThreads(
  fid: string,
  page = 1
): Promise<{ threads: ThreadSummary[]; hasNextPage: boolean; isDemo: boolean }> {
  const baseUrl = getForumBaseUrl()
  if (!baseUrl) {
    return {
      threads: DEMO_THREADS[fid] || DEMO_THREADS["2"],
      hasNextPage: false,
      isDemo: true,
    }
  }

function extractThreadsFromHtml(html: string, baseUrl: string): ThreadSummary[] {
  const threads: ThreadSummary[] = []
  const seen = new Set<string>()
  const hrefPattern =
    /href=["']([^"']*(?:forum\.php\?mod=viewthread&(?:amp;)?tid=|thread-)(\d+)(?:-\d+-\d+\.html)?[^"']*)["'][^>]*>([\s\S]*?)<\/a>/i

  // 优先匹配 Discuz 触屏版列表项 <li>...</li> 或 PC 版 <tbody id="normalthread_...">
  const itemRegex = /<(?:li\b[^>]*>|tbody\b[^>]*id=["']normalthread_\d+["'][^>]*>)([\s\S]*?)<\/(?:li|tbody)>/gi
  let itemMatch: RegExpExecArray | null
  while ((itemMatch = itemRegex.exec(html)) !== null) {
    const block = itemMatch[1]
    const linkMatch = block.match(hrefPattern)
    if (!linkMatch) continue
    const rawHref = decodeHtmlEntities(linkMatch[1])
    const tid = linkMatch[2]
    const title = stripTags(linkMatch[3]).replace(/\s+/g, " ").trim()
    if (!tid || !title || seen.has(tid)) continue

    const authorMatch =
      block.match(/class=["'][^"']*\bby\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:span|td)>/i) ||
      block.match(/<cite>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)
    const numMatch = block.match(/class=["'][^"']*\bnum\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:span|td)>/i)

    seen.add(tid)
    threads.push({
      tid,
      title,
      url: resolveUrl(rawHref, baseUrl),
      author: authorMatch ? stripTags(authorMatch[1]) || "论坛用户" : "论坛用户",
      replies: numMatch ? stripTags(numMatch[1]) || "-" : "-",
    })
  }

  // 兜底：匹配任意 viewthread / thread- 链接
  if (threads.length === 0) {
    const threadRegex = new RegExp(hrefPattern.source, "gi")
    let match: RegExpExecArray | null
    while ((match = threadRegex.exec(html)) !== null) {
      const rawHref = decodeHtmlEntities(match[1])
      const tid = match[2]
      const title = stripTags(match[3]).replace(/\s+/g, " ").trim()
      if (!tid || !title || seen.has(tid)) continue
      seen.add(tid)
      threads.push({
        tid,
        title,
        url: resolveUrl(rawHref, baseUrl),
        author: "论坛用户",
        replies: "-",
      })
    }
  }

  return threads
}

export async function fetchThreads(
  fid: string,
  page = 1
): Promise<{ threads: ThreadSummary[]; hasNextPage: boolean; isDemo: boolean }> {
  const baseUrl = getForumBaseUrl()
  if (!baseUrl) {
    return {
      threads: DEMO_THREADS[fid] || DEMO_THREADS["2"],
      hasNextPage: false,
      isDemo: true,
    }
  }

  let html = await fetchHtml(`${baseUrl}/forum.php?mod=forumdisplay&fid=${fid}&page=${page}&mobile=2`)
  let threads = extractThreadsFromHtml(html, baseUrl)

  if (threads.length === 0) {
    html = await fetchHtml(`${baseUrl}/forum.php?mod=forumdisplay&fid=${fid}&page=${page}`)
    threads = extractThreadsFromHtml(html, baseUrl)
  }

  const hasNextPage =
    new RegExp(`page=${page + 1}\\b`, "i").test(html) ||
    new RegExp(`forum-${fid}-${page + 1}\\.html`, "i").test(html)
  return { threads, hasNextPage, isDemo: false }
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
  return html.slice(contentStart, Math.min(html.length, contentStart + 12000))
}

function extractPostsFromHtml(html: string, tid: string, page: number, baseUrl: string): ThreadDetail["posts"] {
  const posts: ThreadDetail["posts"] = []

  const postSplitRegex = /<div\b[^>]*(?:class=["'][^"']*\bplc\b[^"']*["']|id=["']post_\d+["'])[^>]*>/gi
  const indices: number[] = []
  let splitMatch: RegExpExecArray | null
  while ((splitMatch = postSplitRegex.exec(html)) !== null) {
    indices.push(splitMatch.index)
  }

  for (let i = 0; i < indices.length; i += 1) {
    const start = indices[i]
    const end = i + 1 < indices.length ? indices[i + 1] : html.length
    const chunk = html.slice(start, end)

    const msgHtml =
      extractBalancedTagInner(chunk, /<div\b[^>]*class=["'][^"']*\bmessage\b[^"']*["'][^>]*>/i, "div") ||
      extractBalancedTagInner(chunk, /<td\b[^>]*class=["'][^"']*\bt_f\b[^"']*["'][^>]*>/i, "td") ||
      extractBalancedTagInner(chunk, /<div\b[^>]*id=["']postmessage_\d+["'][^>]*>/i, "div")

    if (!msgHtml) continue

    const authorMatch =
      chunk.match(/<a\b[^>]*class=["'][^"']*\bblue\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/i) ||
      chunk.match(/<div\b[^>]*class=["'][^"']*\bauthi\b[^"']*["'][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)
    const floorMatch = chunk.match(/<em>\s*([^<]{1,12})\s*<\/em>/i)
    const timeMatch = chunk.match(/\d{4}-\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/)

    const blocks = parseHtmlToBlocks(msgHtml, baseUrl)
    if (blocks.length === 0) continue

    posts.push({
      pid: `${tid}-${page}-${i}`,
      author: authorMatch ? stripTags(authorMatch[1]) || "匿名用户" : "匿名用户",
      floor: floorMatch ? stripTags(floorMatch[1]) : `${i + 1}楼`,
      time: timeMatch ? timeMatch[0] : "",
      blocks,
    })
  }

  return posts
}

export async function fetchThreadDetail(
  tid: string,
  page = 1,
  threadUrl?: string
): Promise<ThreadDetail> {
  const baseUrl = getForumBaseUrl()
  if (!baseUrl) {
    return {
      tid,
      title: "Discuz HTML 原生渲染演示帖",
      hasNextPage: false,
      posts: [
        {
          pid: "1",
          author: "Admin",
          floor: "1楼",
          time: "2026-12-29 16:00",
          blocks: parseHtmlToBlocks(
            `<p>这是由 Discuz HTML 拆分后通过 SwiftUI 风格原生组件渲染的正文内容。</p>
            <blockquote>这是一段引用内容（blockquote），会渲染成带缩进与背景的原生引用卡片。</blockquote>
            <pre>const ok = true; // 代码块示例</pre>
            <p>请在首页右上角「设置」中填入你的 Discuz 论坛地址，即可开始实测抓取。</p>`
          ),
        },
        {
          pid: "2",
          author: "Reader",
          floor: "2楼",
          time: "2026-12-29 16:05",
          blocks: [{ type: "text", text: "支持楼层、引用、代码块与图片链接拆分渲染。" }],
        },
      ],
    }
  }

  const candidateUrls: string[] = []
  if (page === 1 && threadUrl) {
    candidateUrls.push(threadUrl)
  }
  candidateUrls.push(`${baseUrl}/forum.php?mod=viewthread&tid=${tid}&page=${page}&mobile=2`)
  candidateUrls.push(`${baseUrl}/forum.php?mod=viewthread&tid=${tid}&page=${page}`)

  let html = ""
  let lastErr: unknown = null
  let posts: ThreadDetail["posts"] = []

  for (const targetUrl of candidateUrls) {
    try {
      html = await fetchHtml(targetUrl)
      posts = extractPostsFromHtml(html, tid, page, baseUrl)
      if (posts.length > 0) break
    } catch (err) {
      lastErr = err
    }
  }

  if (!html && lastErr) {
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr))
  }

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
  const title = titleMatch ? stripTags(titleMatch[1]).replace(/\s*-\s*Powered by Discuz!.*$/i, "") : `帖子 #${tid}`

  // 兜底提取（限制最多 40 块，防止整页 DOM 过大导致卡顿）
  if (posts.length === 0) {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
    const bodyHtml = bodyMatch ? bodyMatch[1] : html
    const blocks = parseHtmlToBlocks(bodyHtml, baseUrl).slice(0, 40)
    posts.push({
      pid: `${tid}-p${page}`,
      author: `兜底解析（${title}）`,
      floor: `第 ${page} 页`,
      time: "",
      blocks: blocks.length > 0 ? blocks : [{ type: "text", text: `未提取到正文内容（页面标题: ${title}）` }],
    })
  }

  return {
    tid,
    title,
    hasNextPage:
      new RegExp(`page=${page + 1}\\b`, "i").test(html) ||
      new RegExp(`thread-${tid}-${page + 1}-`, "i").test(html),
    posts,
  }
}
