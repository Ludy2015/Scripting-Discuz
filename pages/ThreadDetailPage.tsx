import {
  Button,
  HStack,
  Image,
  List,
  ProgressView,
  Section,
  Spacer,
  Text,
  VStack,
  useEffect,
  useState,
} from "scripting"
import { ContentBlockRow } from "../components/RichContentView"
import { VideoPlayerBox } from "../components/VideoPlayerBox"
import { fetchThreadMainPost, isFavoriteThread, toggleFavoriteThread } from "../services/discuz"
import { openAttachmentInBrowser } from "../services/imageCache"
import type { ThreadMainPost } from "../types/forum"

interface ThreadDetailPageProps {
  tid: string
  initialTitle: string
  threadUrl: string
  isVideo?: boolean
}

export function ThreadDetailPage({ tid, initialTitle, threadUrl, isVideo }: ThreadDetailPageProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [post, setPost] = useState<ThreadMainPost | null>(null)
  const [favorited, setFavorited] = useState<boolean>(isFavoriteThread(tid))

  const loadMainPost = async () => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchThreadMainPost(threadUrl, tid, initialTitle, Boolean(isVideo))
      setPost(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const handleOpenInBrowser = async () => {
    try {
      await openAttachmentInBrowser(threadUrl, post?.title || initialTitle)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleToggleFavorite = () => {
    const res = toggleFavoriteThread({
      tid,
      title: post?.title || initialTitle,
      url: threadUrl,
      author: post?.author || "楼主",
      time: post?.time || "",
      isVideo: Boolean(isVideo || post?.videoUrl),
    })
    setFavorited(res.added)
  }

  useEffect(() => {
    loadMainPost()
  }, [tid, threadUrl])

  return (
    <List
      navigationTitle={post?.title || initialTitle}
      navigationBarTitleDisplayMode="inline"
      refreshable={loadMainPost}
      toolbarVisibility={{ visibility: "hidden", bars: ["tabBar"] }}
      toolbar={{
        topBarTrailing: [
          <Button action={handleToggleFavorite}>
            <Image
              systemName={favorited ? "star.fill" : "star"}
              foregroundStyle={favorited ? "systemOrange" : "systemBlue"}
            />
          </Button>,
          <Button action={handleOpenInBrowser}>
            <Image systemName="safari" />
          </Button>,
        ],
      }}
    >
      {loading && !post ? (
        <Section>
          <HStack spacing={10}>
            <ProgressView />
            <Text foregroundStyle="secondary">正在加载内容...</Text>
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
          <VStack alignment="leading" spacing={8} padding={{ vertical: 4 }}>
            <Text font="headline" bold foregroundStyle="primary">
              {post.title}
            </Text>
            <HStack spacing={8}>
              <Text font="caption" foregroundStyle="secondary">
                发帖人: {post.author}
              </Text>
              <Spacer />
              <Text font="caption" foregroundStyle="secondary">
                {post.time || "未知时间"}
              </Text>
            </HStack>
          </VStack>
        </Section>
      ) : null}

      {post?.videoUrl ? (
        <Section>
          <VideoPlayerBox videoUrl={post.videoUrl} />
        </Section>
      ) : null}

      {post && post.blocks.length > 0 ? (
        <Section header={<Text>{post.videoUrl ? "视频简介" : "正文"}</Text>}>
          {post.blocks.map((block, index) => (
            <ContentBlockRow key={index} block={block} />
          ))}
        </Section>
      ) : null}
    </List>
  )
}
