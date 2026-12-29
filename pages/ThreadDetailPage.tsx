import {
  Button,
  HStack,
  List,
  ProgressView,
  Section,
  Spacer,
  Text,
  VStack,
  useEffect,
  useState,
} from "scripting"
import { RichContentView } from "../components/RichContentView"
import { fetchThreadDetail } from "../services/discuz"
import type { ThreadDetail } from "../types/forum"

interface ThreadDetailPageProps {
  tid: string
  initialTitle: string
  threadUrl?: string
}

export function ThreadDetailPage({ tid, initialTitle, threadUrl }: ThreadDetailPageProps) {
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [detail, setDetail] = useState<ThreadDetail | null>(null)

  const loadDetail = async (targetPage: number) => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchThreadDetail(tid, targetPage, threadUrl)
      setDetail(data)
      setPage(targetPage)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDetail(1)
  }, [tid])

  return (
    <List
      navigationTitle={detail?.title || initialTitle}
      navigationBarTitleDisplayMode="inline"
      toolbar={{
        topBarTrailing: <Button title="刷新" action={() => loadDetail(page)} />,
      }}
    >
      {loading ? (
        <Section>
          <HStack spacing={10}>
            <ProgressView />
            <Text foregroundStyle="secondary">正在抓取帖子内容...</Text>
          </HStack>
        </Section>
      ) : null}

      {error ? (
        <Section>
          <VStack alignment="leading" spacing={8}>
            <Text foregroundStyle="red">加载失败：{error}</Text>
            <Button title="重试" action={() => loadDetail(page)} />
          </VStack>
        </Section>
      ) : null}

      {detail?.posts.map((post) => (
        <Section
          key={post.pid}
          header={
            <HStack>
              <Text>{post.author}</Text>
              <Spacer />
              <Text>
                {post.floor}
                {post.time ? ` · ${post.time}` : ""}
              </Text>
            </HStack>
          }
        >
          <RichContentView blocks={post.blocks} />
        </Section>
      ))}

      {page > 1 || detail?.hasNextPage ? (
        <Section>
          <HStack>
            {page > 1 ? <Button title="上一页" action={() => loadDetail(page - 1)} /> : null}
            <Spacer />
            {detail?.hasNextPage ? <Button title="下一页" action={() => loadDetail(page + 1)} /> : null}
          </HStack>
        </Section>
      ) : null}
    </List>
  )
}
