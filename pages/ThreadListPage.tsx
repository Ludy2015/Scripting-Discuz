import {
  Button,
  HStack,
  Image,
  List,
  NavigationLink,
  ProgressView,
  ScrollView,
  Section,
  Spacer,
  Text,
  VStack,
  ZStack,
  useEffect,
  useState,
} from "scripting"
import { fetchCategoryThreads } from "../services/discuz"
import { downloadImageToTemp } from "../services/imageCache"
import type { ForumCategory, ThreadSummary } from "../types/forum"
import { ThreadDetailPage } from "./ThreadDetailPage"

interface ThreadListPageProps {
  category: ForumCategory
}

function CoverImage({ coverUrl, duration }: { coverUrl?: string; duration?: string }) {
  const [fallbackPath, setFallbackPath] = useState("")
  const [failed, setFailed] = useState(false)

  const handleImageError = () => {
    if (!coverUrl || fallbackPath || failed) return
    downloadImageToTemp(coverUrl)
      .then((path) => setFallbackPath(path))
      .catch(() => setFailed(true))
  }

  return (
    <ZStack alignment="topTrailing" frame={{ maxWidth: "infinity", height: 115 }}>
      <VStack
        frame={{ maxWidth: "infinity", height: 115 }}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
        clipShape={{ type: "rect", cornerRadius: 8 }}
      >
        {fallbackPath ? (
          <Image
            filePath={fallbackPath}
            resizable
            scaleToFill
            frame={{ maxWidth: "infinity", height: 115 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
          />
        ) : coverUrl && !failed ? (
          <Image
            imageUrl={coverUrl}
            placeholder={
              <VStack frame={{ maxWidth: "infinity", height: 115 }}>
                <Spacer />
                <HStack>
                  <Spacer />
                  <ProgressView />
                  <Spacer />
                </HStack>
                <Spacer />
              </VStack>
            }
            resizable
            scaleToFill
            frame={{ maxWidth: "infinity", height: 115 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
            onError={handleImageError}
          />
        ) : (
          <VStack frame={{ maxWidth: "infinity", height: 115 }}>
            <Spacer />
            <HStack>
              <Spacer />
              <Image
                systemName="play.rectangle.fill"
                foregroundStyle="secondary"
                resizable
                scaleToFit
                frame={{ width: 28, height: 22 }}
              />
              <Spacer />
            </HStack>
            <Spacer />
          </VStack>
        )}
      </VStack>

      {duration ? (
        <VStack padding={6}>
          <Text
            font="caption"
            foregroundStyle="white"
            padding={{ horizontal: 6, vertical: 2 }}
            background={{ style: "black", shape: { type: "rect", cornerRadius: 4 } }}
          >
            {duration}
          </Text>
        </VStack>
      ) : null}
    </ZStack>
  )
}

function VideoGridCard({ thread }: { thread: ThreadSummary }) {
  return (
    <NavigationLink
      destination={
        <ThreadDetailPage
          tid={thread.tid}
          initialTitle={thread.title}
          threadUrl={thread.url}
          isVideo={true}
        />
      }
    >
      <VStack
        alignment="leading"
        spacing={8}
        padding={8}
        frame={{ maxWidth: "infinity", alignment: "leading" }}
        background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 10 } }}
      >
        <CoverImage coverUrl={thread.coverUrl} duration={thread.duration} />
        <HStack frame={{ maxWidth: "infinity", alignment: "leading" }}>
          <Text
            font="subheadline"
            bold
            foregroundStyle={{ light: "black", dark: "white" }}
            frame={{ maxWidth: "infinity", alignment: "leading" }}
          >
            {thread.title}
          </Text>
        </HStack>
      </VStack>
    </NavigationLink>
  )
}

export function ThreadListPage({ category }: ThreadListPageProps) {
  const isVideoCategory = category.group === "在线视频区"
  const isImageGalleryCategory = category.group === "色花图片"
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState("")
  const [threads, setThreads] = useState<ThreadSummary[]>([])
  const [hasNextPage, setHasNextPage] = useState(false)

  const loadThreads = async (targetPage: number, append = false) => {
    if (!category.url) {
      setLoading(false)
      setError("该分类尚未设置 FID，请返回主页底部「分类管理」中点编辑并填入数字 FID")
      return
    }
    if (append) {
      if (loadingMore) return
      setLoadingMore(true)
    } else {
      setLoading(true)
    }
    setError("")
    try {
      const result = await fetchCategoryThreads(category.url, targetPage, isVideoCategory)
      if (append) {
        setThreads((prev) => {
          const seen = new Set(prev.map((item) => item.tid))
          const next = result.threads.filter((item) => !seen.has(item.tid))
          return [...prev, ...next]
        })
      } else {
        setThreads(result.threads)
      }
      setHasNextPage(result.hasNextPage)
      setPage(targetPage)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    loadThreads(1, false)
  }, [category.id])

  if (isVideoCategory) {
    const leftColumn: ThreadSummary[] = []
    const rightColumn: ThreadSummary[] = []
    threads.forEach((item, index) => {
      if (index % 2 === 0) {
        leftColumn.push(item)
      } else {
        rightColumn.push(item)
      }
    })

    return (
      <ScrollView
        navigationTitle={category.name}
        navigationBarTitleDisplayMode="inline"
        refreshable={() => loadThreads(1, false)}
        toolbarVisibility={{ visibility: "hidden", bars: ["tabBar"] }}
        toolbar={{
          topBarTrailing: <Button title="刷新" action={() => loadThreads(1, false)} />,
        }}
      >
        <VStack alignment="leading" spacing={12} padding={12}>
          {loading && threads.length === 0 ? (
            <HStack spacing={10}>
              <ProgressView />
              <Text foregroundStyle="secondary">正在加载视频列表...</Text>
            </HStack>
          ) : null}

          {error ? (
            <VStack alignment="leading" spacing={8}>
              <Text foregroundStyle="red">加载失败：{error}</Text>
              <Button title="重试" action={() => loadThreads(page, false)} />
            </VStack>
          ) : null}

          {threads.length > 0 ? (
            <Text font="caption" foregroundStyle="secondary">
              已加载 {threads.length} 个视频（第 {page} 页）
            </Text>
          ) : null}

          {threads.length > 0 ? (
            <HStack alignment="top" spacing={10}>
              <VStack spacing={10} frame={{ maxWidth: "infinity" }}>
                {leftColumn.map((thread) => (
                  <VideoGridCard key={thread.tid} thread={thread} />
                ))}
              </VStack>
              <VStack spacing={10} frame={{ maxWidth: "infinity" }}>
                {rightColumn.map((thread) => (
                  <VideoGridCard key={thread.tid} thread={thread} />
                ))}
              </VStack>
            </HStack>
          ) : null}

          {hasNextPage ? (
            <HStack padding={{ top: 8, bottom: 16 }}>
              <Spacer />
              <Button
                title={loadingMore ? "加载中..." : "下一页"}
                action={() => loadThreads(page + 1, true)}
              />
              <Spacer />
            </HStack>
          ) : null}
        </VStack>
      </ScrollView>
    )
  }

  return (
    <List
      navigationTitle={category.name}
      navigationBarTitleDisplayMode="inline"
      toolbarVisibility={{ visibility: "hidden", bars: ["tabBar"] }}
      toolbar={{
        topBarTrailing: <Button title="刷新" action={() => loadThreads(1, false)} />,
      }}
    >
      {loading && threads.length === 0 ? (
        <Section>
          <HStack spacing={10}>
            <ProgressView />
            <Text foregroundStyle="secondary">正在加载帖子列表...</Text>
          </HStack>
        </Section>
      ) : null}

      {error ? (
        <Section>
          <VStack alignment="leading" spacing={8}>
            <Text foregroundStyle="red">加载失败：{error}</Text>
            <Button title="重试" action={() => loadThreads(page, false)} />
          </VStack>
        </Section>
      ) : null}

      <Section header={<Text>已加载 {threads.length} 条（第 {page} 页）</Text>}>
        {threads.map((thread) => (
          <NavigationLink
            key={thread.tid}
            destination={
              <ThreadDetailPage
                tid={thread.tid}
                initialTitle={thread.title}
                threadUrl={thread.url}
                isVideo={false}
                isImageGallery={isImageGalleryCategory}
              />
            }
          >
            <VStack alignment="leading" spacing={8} padding={{ vertical: 4 }}>
              <Text font="headline" foregroundStyle="primary">
                {thread.title}
              </Text>
              <HStack spacing={8}>
                <Text font="caption" foregroundStyle="secondary">
                  发帖人: {thread.author}
                </Text>
                <Spacer />
                <Text font="caption" foregroundStyle="secondary">
                  {thread.time || "未知时间"}
                </Text>
              </HStack>
            </VStack>
          </NavigationLink>
        ))}
      </Section>

      {hasNextPage ? (
        <Section>
          <HStack>
            <Spacer />
            <Button
              title={loadingMore ? "加载中..." : "下一页"}
              action={() => loadThreads(page + 1, true)}
            />
            <Spacer />
          </HStack>
        </Section>
      ) : null}
    </List>
  )
}
