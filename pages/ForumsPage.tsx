import {
  Button,
  HStack,
  Image,
  List,
  Navigation,
  NavigationLink,
  NavigationStack,
  ProgressView,
  Section,
  Spacer,
  Text,
  TextField,
  Toggle,
  VStack,
  useEffect,
  useState,
} from "scripting"
import {
  fetchForums,
  getForumBaseUrl,
  getForumCharset,
  getForumCookie,
  setForumBaseUrl,
  setForumCharset,
  setForumCookie,
} from "../services/discuz"
import type { ForumSection } from "../types/forum"
import { ThreadListPage } from "./ThreadListPage"

export function ForumsPage() {
  const dismiss = Navigation.useDismiss()
  const [baseUrlInput, setBaseUrlInput] = useState(getForumBaseUrl())
  const [cookieInput, setCookieInput] = useState(getForumCookie())
  const [useGbk, setUseGbk] = useState(getForumCharset() === "gbk")
  const [showSettings, setShowSettings] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isDemo, setIsDemo] = useState(false)
  const [error, setError] = useState("")
  const [forums, setForums] = useState<ForumSection[]>([])

  const loadForums = async () => {
    setLoading(true)
    setError("")
    try {
      const result = await fetchForums()
      setForums(result.forums)
      setIsDemo(result.isDemo)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadForums()
  }, [])

  const handleSaveConfig = async () => {
    setForumBaseUrl(baseUrlInput)
    setForumCookie(cookieInput)
    setForumCharset(useGbk ? "gbk" : "utf-8")
    setShowSettings(false)
    await loadForums()
  }

  return (
    <NavigationStack tint="systemBlue">
      <List
        tint="systemBlue"
        navigationTitle="Discuz 论坛"
        navigationBarTitleDisplayMode="inline"
        toolbar={{
          cancellationAction: <Button title="关闭" action={() => dismiss()} />,
          topBarTrailing: [
            <Button title={showSettings ? "收起设置" : "设置"} action={() => setShowSettings(!showSettings)} />,
            <Button title="刷新" action={() => loadForums()} />,
          ],
        }}
      >
        {showSettings ? (
          <Section header={<Text>站点配置</Text>}>
            <TextField
              title="论坛地址"
              prompt="https://example.com"
              value={baseUrlInput}
              onChanged={setBaseUrlInput}
            />
            <TextField
              title="Cookie (可选)"
              prompt="需要登录或年龄确认时填写"
              value={cookieInput}
              onChanged={setCookieInput}
            />
            <Toggle
              title="使用 GBK 编码"
              value={useGbk}
              onChanged={setUseGbk}
            />
            <Button title="保存并加载" action={handleSaveConfig} />
          </Section>
        ) : null}

        {isDemo ? (
          <Section>
            <Text font="caption" foregroundStyle="secondary">
              当前展示为演示数据。点击右上角「设置」填入目标 Discuz 网址即可实测抓取。
            </Text>
          </Section>
        ) : null}

        {loading ? (
          <HStack spacing={10}>
            <ProgressView />
            <Text foregroundStyle="secondary">正在抓取版块列表...</Text>
          </HStack>
        ) : null}

        {error ? (
          <Section>
            <VStack alignment="leading" spacing={8}>
              <Text foregroundStyle="red">抓取失败：{error}</Text>
              <Button title="重试" action={() => loadForums()} />
            </VStack>
          </Section>
        ) : null}

        <Section header={<Text>版块列表</Text>}>
          {forums.map((forum) => (
            <NavigationLink
              key={forum.fid}
              destination={<ThreadListPage forum={forum} />}
            >
              <HStack spacing={10}>
                <Image systemName="folder" foregroundStyle="systemBlue" />
                <VStack alignment="leading" spacing={2}>
                  <Text font="headline" foregroundStyle="primary">
                    {forum.name}
                  </Text>
                  {forum.description ? (
                    <Text font="caption" foregroundStyle="secondary">
                      {forum.description}
                    </Text>
                  ) : null}
                </VStack>
                <Spacer />
                {forum.todayPosts ? (
                  <Text font="caption" foregroundStyle="secondary">
                    今日 {forum.todayPosts}
                  </Text>
                ) : null}
              </HStack>
            </NavigationLink>
          ))}
        </Section>
      </List>
    </NavigationStack>
  )
}
