import {
  Button,
  HStack,
  List,
  ProgressView,
  ScrollView,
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
}

export function ThreadDetailPage({ tid, initialTitle }: ThreadDetailPageProps) {
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [detail, setDetail] = useState<ThreadDetail | null>(null)

  const loadDetail = async (targetPage: number) => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchThreadDetail(tid, targetPage)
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

  if (loading && !detail) {
    return (
      <List navigationTitle={initialTitle} navigationBarTitleDisplayMode="inline">
        <HStack spacing={10}>
          <ProgressView />
          <Text foregroundStyle="secondary">正在抓取帖子内容...</Text>
        </HStack>
      </List>
    )
  }

  if (error && !detail) {
    return (
      <List navigationTitle={initialTitle} navigationBarTitleDisplayMode="inline">
        <VStack alignment="leading" spacing={10}>
          <Text foregroundStyle="red">加载失败：{error}</Text>
          <Button title="重试" action={() => loadDetail(page)} />
        </VStack>
      </List>
    )
  }

  return (
    <ScrollView
      navigationTitle={detail?.title || initialTitle}
      navigationBarTitleDisplayMode="inline"
      toolbar={{
        topBarTrailing: <Button title="刷新" action={() => loadDetail(page)} />,
      }}
    >
      <VStack alignment="leading" spacing={12} padding={16}>
        {detail?.posts.map((post) => (
          <VStack
            key={post.pid}
            alignment="leading"
            spacing={8}
            padding={12}
            background={{ style: "secondarySystemGroupedBackground", shape: { type: "rect", cornerRadius: 10 } }}
          >
            <HStack>
              <Text font="headline" foregroundStyle="primary">
                {post.author}
              </Text>
              <Spacer />
              <Text font="caption" foregroundStyle="secondary">
                {post.floor}
                {post.time ? ` · ${post.time}` : ""}
              </Text>
            </HStack>
            <RichContentView blocks={post.blocks} />
          </VStack>
        ))}

        <HStack spacing={12}>
          {page > 1 ? (
            <Button title="上一页" action={() => loadDetail(page - 1)} />
          ) : null}
          <Spacer />
          {detail?.hasNextPage ? (
            <Button title="下一页" action={() => loadDetail(page + 1)} />
          ) : null}
        </HStack>
      </VStack>
    </ScrollView>
  )
}
