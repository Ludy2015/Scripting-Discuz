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
  const [error, setError] = useState("")
  const [threads, setThreads] = useState<ThreadSummary[]>([])
  const [hasNextPage, setHasNextPage] = useState(false)

  const loadThreads = async (targetPage: number) => {
    setLoading(true)
    setError("")
    try {
      const result = await fetchCategoryThreads(category.url, targetPage)
      setThreads(result.threads)
      setHasNextPage(result.hasNextPage)
      setPage(targetPage)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadThreads(1)
  }, [category.id])

  return (
    <List
      navigationTitle={category.name}
      navigationBarTitleDisplayMode="inline"
      toolbar={{
        topBarTrailing: <Button title="刷新" action={() => loadThreads(page)} />,
      }}
    >
      {loading ? (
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
            <Button title="重试" action={() => loadThreads(page)} />
          </VStack>
        </Section>
      ) : null}

      <Section header={<Text>第 {page} 页</Text>}>
        {threads.map((thread) => (
          <NavigationLink
            key={thread.tid}
            destination={
              <ThreadDetailPage
                tid={thread.tid}
                initialTitle={thread.title}
                threadUrl={thread.url}
              />
            }
          >
            <VStack alignment="leading" spacing={4}>
              <Text font="headline" foregroundStyle="primary">
                {thread.title}
              </Text>
              <HStack>
                <Text font="caption" foregroundStyle="secondary">
                  {thread.author}
                </Text>
                <Spacer />
                {thread.time ? (
                  <Text font="caption" foregroundStyle="secondary">
                    {thread.time}
                  </Text>
                ) : null}
              </HStack>
            </VStack>
          </NavigationLink>
        ))}
      </Section>

      {page > 1 || hasNextPage ? (
        <Section>
          <HStack>
            {page > 1 ? <Button title="上一页" action={() => loadThreads(page - 1)} /> : null}
            <Spacer />
            {hasNextPage ? <Button title="下一页" action={() => loadThreads(page + 1)} /> : null}
          </HStack>
        </Section>
      ) : null}
    </List>
  )
}
