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
  useState,
} from "scripting"
import {
  getCategories,
  getFetchMode,
  getForumCharset,
  getForumCookie,
  openAuthWebView,
  setFetchMode,
  setForumCharset,
  setForumCookie,
  syncGroupedCategoriesFromHome,
} from "../services/discuz"
import type { ForumCategory } from "../types/forum"
import { CategoryManagePage } from "./CategoryManagePage"
import { ThreadListPage } from "./ThreadListPage"

export function ForumsPage() {
  const dismiss = Navigation.useDismiss()
  const [categories, setCategories] = useState<ForumCategory[]>(getCategories())
  const [cookieInput, setCookieInput] = useState(getForumCookie())
  const [useWebView, setUseWebView] = useState(getFetchMode() === "webview")
  const [useGbk, setUseGbk] = useState(getForumCharset() === "gbk")
  const [showSettings, setShowSettings] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [statusMsg, setStatusMsg] = useState("")

  const handleSaveConfig = () => {
    setForumCookie(cookieInput)
    setFetchMode(useWebView ? "webview" : "fetch")
    setForumCharset(useGbk ? "gbk" : "utf-8")
    setShowSettings(false)
  }

  const handleOpenWebAuth = async () => {
    setStatusMsg("")
    try {
      const capturedCookie = await openAuthWebView(categories[0]?.url)
      if (capturedCookie) {
        setCookieInput(capturedCookie)
      }
      setStatusMsg("网页认证完成，可点「同步分组」或点击分类进入")
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    }
  }

  const handleSyncGrouped = async () => {
    if (syncing) return
    setSyncing(true)
    setStatusMsg("")
    try {
      const next = await syncGroupedCategoriesFromHome()
      setCategories(next)
      setStatusMsg(`已按分组同步 ${next.length} 个版块`)
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    } finally {
      setSyncing(false)
    }
  }

  const groupedList: { groupName: string; items: ForumCategory[] }[] = []
  const groupIndexMap = new Map<string, number>()
  for (const cat of categories) {
    const groupName = cat.group || "默认分组"
    const idx = groupIndexMap.get(groupName)
    if (idx === undefined) {
      groupIndexMap.set(groupName, groupedList.length)
      groupedList.push({ groupName, items: [cat] })
    } else {
      groupedList[idx].items.push(cat)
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
            <Button title="同步分组" action={handleSyncGrouped} />,
            <Button title="网页认证" action={handleOpenWebAuth} />,
            <Button title={showSettings ? "收起" : "设置"} action={() => setShowSettings(!showSettings)} />,
          ],
        }}
      >
        {showSettings ? (
          <Section header={<Text>抓取设置</Text>}>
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
          </Section>
        ) : null}

        {syncing ? (
          <Section>
            <HStack spacing={10}>
              <ProgressView />
              <Text foregroundStyle="secondary">正在按分组抓取论坛主页...</Text>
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

        {groupedList.map((group) => (
          <Section key={group.groupName} header={<Text>{group.groupName}</Text>}>
            {group.items.map((category) => (
              <NavigationLink
                key={category.id}
                destination={<ThreadListPage category={category} />}
              >
                <HStack spacing={10}>
                  <Image systemName={category.icon || "folder.fill"} foregroundStyle="systemBlue" />
                  <Text font="headline" foregroundStyle="primary">
                    {category.name}
                  </Text>
                  <Spacer />
                </HStack>
              </NavigationLink>
            ))}
          </Section>
        ))}

        <Section>
          <NavigationLink
            destination={<CategoryManagePage onCategoriesChange={setCategories} />}
          >
            <HStack spacing={10}>
              <Image systemName="slider.horizontal.3" foregroundStyle="systemBlue" />
              <Text font="body" foregroundStyle="systemBlue">
                分类管理（增删改）
              </Text>
              <Spacer />
            </HStack>
          </NavigationLink>
        </Section>
      </List>
    </NavigationStack>
  )
}
