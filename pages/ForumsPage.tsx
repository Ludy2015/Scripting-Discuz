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
  useState,
} from "scripting"
import {
  addCustomCategory,
  discoverCategories,
  getCategories,
  getFetchMode,
  getForumCharset,
  getForumCookie,
  openAuthWebView,
  setFetchMode,
  setForumCharset,
  setForumCookie,
} from "../services/discuz"
import type { ForumCategory } from "../types/forum"
import { ThreadListPage } from "./ThreadListPage"

export function ForumsPage() {
  const dismiss = Navigation.useDismiss()
  const [categories, setCategories] = useState<ForumCategory[]>(getCategories())
  const [cookieInput, setCookieInput] = useState(getForumCookie())
  const [useWebView, setUseWebView] = useState(getFetchMode() === "webview")
  const [useGbk, setUseGbk] = useState(getForumCharset() === "gbk")
  const [showSettings, setShowSettings] = useState(false)
  const [newCatName, setNewCatName] = useState("")
  const [newCatUrl, setNewCatUrl] = useState("")
  const [discovering, setDiscovering] = useState(false)
  const [statusMsg, setStatusMsg] = useState("")

  const handleSaveConfig = () => {
    setForumCookie(cookieInput)
    setFetchMode(useWebView ? "webview" : "fetch")
    setForumCharset(useGbk ? "gbk" : "utf-8")
    setShowSettings(false)
  }

  const handleAddCategory = () => {
    setStatusMsg("")
    try {
      const next = addCustomCategory(newCatName, newCatUrl)
      setCategories(next)
      setNewCatName("")
      setNewCatUrl("")
      setStatusMsg("已添加分类到主页")
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    }
  }

  const handleDiscoverCategories = async () => {
    setDiscovering(true)
    setStatusMsg("")
    try {
      const next = await discoverCategories()
      setCategories(next)
      setStatusMsg(`已同步分类，共 ${next.length} 个`)
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setDiscovering(false)
    }
  }

  const handleOpenWebAuth = async () => {
    setStatusMsg("")
    try {
      const capturedCookie = await openAuthWebView(categories[0]?.url)
      if (capturedCookie) {
        setCookieInput(capturedCookie)
      }
      setStatusMsg("网页认证完成，可点击分类或「同步分类」")
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <NavigationStack tint="systemBlue">
      <List
        tint="systemBlue"
        navigationTitle="论坛分类"
        navigationBarTitleDisplayMode="inline"
        toolbar={{
          cancellationAction: <Button title="关闭" action={() => dismiss()} />,
          topBarTrailing: [
            <Button title="同步分类" action={handleDiscoverCategories} />,
            <Button title="网页认证" action={handleOpenWebAuth} />,
            <Button title={showSettings ? "收起" : "设置"} action={() => setShowSettings(!showSettings)} />,
          ],
        }}
      >
        {showSettings ? (
          <Section header={<Text>抓取设置与添加分类</Text>}>
            <Toggle
              title="WebView 抓取（自动带全部 Cookie）"
              value={useWebView}
              onChanged={setUseWebView}
            />
            <TextField
              title="Cookie (fetch 模式可选)"
              prompt="手动填写 Cookie"
              value={cookieInput}
              onChanged={setCookieInput}
            />
            <Toggle
              title="使用 GBK 编码 (fetch 模式)"
              value={useGbk}
              onChanged={setUseGbk}
            />
            <Button title="保存抓取设置" action={handleSaveConfig} />

            <TextField
              title="新分类名称"
              prompt="例如：高清原创"
              value={newCatName}
              onChanged={setNewCatName}
            />
            <TextField
              title="新分类网址"
              prompt="https://www.sehuatang.net/forum.php?mod=forumdisplay&fid=..."
              value={newCatUrl}
              onChanged={setNewCatUrl}
            />
            <Button title="添加到主页" action={handleAddCategory} />
          </Section>
        ) : null}

        {discovering ? (
          <Section>
            <HStack spacing={10}>
              <ProgressView />
              <Text foregroundStyle="secondary">正在从论坛同步分类...</Text>
            </HStack>
          </Section>
        ) : null}

        {statusMsg ? (
          <Section>
            <Text font="caption" foregroundStyle="secondary">
              {statusMsg}
            </Text>
          </Section>
        ) : null}

        <Section header={<Text>分类列表</Text>}>
          {categories.map((category) => (
            <NavigationLink
              key={category.id}
              destination={<ThreadListPage category={category} />}
            >
              <HStack spacing={10}>
                <Image systemName="folder.fill" foregroundStyle="systemBlue" />
                <VStack alignment="leading" spacing={2}>
                  <Text font="headline" foregroundStyle="primary">
                    {category.name}
                  </Text>
                  {category.description ? (
                    <Text font="caption" foregroundStyle="secondary">
                      {category.description}
                    </Text>
                  ) : null}
                </VStack>
                <Spacer />
              </HStack>
            </NavigationLink>
          ))}
        </Section>
      </List>
    </NavigationStack>
  )
}
