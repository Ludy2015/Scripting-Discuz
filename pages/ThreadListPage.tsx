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
  useEffect,
  useState,
} from "scripting"
import { fetchCategoryThreads } from "../services/discuz"
import type { ForumCategory, ThreadSummary } from "../types/forum"
import { ThreadDetailPage } from "./ThreadDetailPage"

interface ThreadListPageProps {
  category: ForumCategory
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
        spacing={6}
        padding={8}
        frame={{ maxWidth: "infinity" }}
        background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 10 } }}
      >
        {thread.coverUrl ? (
          <Image
            imageUrl={thread.coverUrl}
            placeholder={<ProgressView />}
            resizable
            scaleToFill
            frame={{ maxWidth: "infinity", height: 110 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
          />
        ) : (
          <VStack
            frame={{ maxWidth: "infinity", height: 110 }}
            background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
          >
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

        <Text font="subheadline" bold foregroundStyle="primary" frame={{ height: 40 }}>
          {thread.title}
        </Text>

        <HStack spacing={4}>
          <Text font="caption" foregroundStyle="secondary">
            {thread.author}
          </Text>
          <Spacer />
          {thread.duration ? (
            <Text font="caption" foregroundStyle="systemBlue">
              {thread.duration}
            </Text>
          ) : thread.time ? (
            <Text font="caption" foregroundStyle="secondary">
              {thread.time}
            </Text>
          ) : null}
        </HStack>
      </VStack>
    </NavigationLink>
  )
}

export function ThreadListPage({ category }: ThreadListPageProps) {
  const isVideoCategory = category.group === "在线视频区"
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
      const result = await fetchCategoryThreads(category.url, targetPage)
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
    const videoPairs: ThreadSummary[][] = []
    for (let i = 0; i < threads.length; i += 2) {
      videoPairs.push(threads.slice(i, i + 2))
    }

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

          {videoPairs.map((pair, rowIdx) => (
            <HStack key={pair[0]?.tid || rowIdx} spacing={10}>
              <VideoGridCard thread={pair[0]} />
              {pair[1] ? (
                <VideoGridCard thread={pair[1]} />
              ) : (
                <VStack frame={{ maxWidth: "infinity" }} />
              )}
            </HStack>
          ))}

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
