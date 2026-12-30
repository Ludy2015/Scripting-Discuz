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
import { fetchThreadMainPost } from "../services/discuz"
import type { ThreadMainPost } from "../types/forum"

interface ThreadDetailPageProps {
  tid: string
  initialTitle: string
  threadUrl: string
}

export function ThreadDetailPage({ tid, initialTitle, threadUrl }: ThreadDetailPageProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [post, setPost] = useState<ThreadMainPost | null>(null)

  const loadMainPost = async () => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchThreadMainPost(threadUrl, tid, initialTitle)
      setPost(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMainPost()
  }, [tid, threadUrl])

  return (
    <List
      navigationTitle={post?.title || initialTitle}
      navigationBarTitleDisplayMode="inline"
      toolbar={{
        topBarTrailing: <Button title="刷新" action={loadMainPost} />,
      }}
    >
      {loading ? (
        <Section>
          <HStack spacing={10}>
            <ProgressView />
            <Text foregroundStyle="secondary">正在加载主楼内容...</Text>
          </HStack>
        </Section>
      ) : null}

      {error ? (
        <Section>
          <VStack alignment="leading" spacing={8}>
            <Text foregroundStyle="red">加载失败：{error}</Text>
            <Button title="重试" action={loadMainPost} />
          </VStack>
        </Section>
      ) : null}

      {post ? (
        <Section>
          <VStack alignment="leading" spacing={12} padding={{ vertical: 4 }}>
            <RichContentView blocks={post.blocks} />
            <HStack spacing={8} padding={{ top: 6 }}>
              <Text font="caption" foregroundStyle="secondary">
                发帖人: {post.author}
              </Text>
              <Spacer />
              <Text font="caption" foregroundStyle="secondary">
                创建时间: {post.time || "未知"}
              </Text>
            </HStack>
          </VStack>
        </Section>
      ) : null}
    </List>
  )
}
