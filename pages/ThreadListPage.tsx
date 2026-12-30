import {
  Button,
  HStack,
  List,
  NavigationLink,
  ProgressView,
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

export function ThreadListPage({ category }: ThreadListPageProps) {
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
                isVideo={category.group === "在线视频区"}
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
