import {
  Button,
  HStack,
  Image,
  List,
  Navigation,
  NavigationLink,
  NavigationStack,
  Section,
  Spacer,
  Text,
  TextField,
  Toggle,
  useState,
} from "scripting"
import {
  getFetchMode,
  getForumCharset,
  getForumCookie,
  openAuthWebView,
  setFetchMode,
  setForumCharset,
  setForumCookie,
} from "../services/discuz"
import type { ForumCategory } from "../types/forum"
import { CategoryManagePage } from "./CategoryManagePage"

interface SettingsPageProps {
  categories: ForumCategory[]
  onCategoriesChange: (next: ForumCategory[]) => void
}

export function SettingsPage({ categories, onCategoriesChange }: SettingsPageProps) {
  const dismiss = Navigation.useDismiss()
  const [cookieInput, setCookieInput] = useState(getForumCookie())
  const [useWebView, setUseWebView] = useState(getFetchMode() === "webview")
  const [useGbk, setUseGbk] = useState(getForumCharset() === "gbk")
  const [statusMsg, setStatusMsg] = useState("")

  const handleSaveConfig = () => {
    setForumCookie(cookieInput)
    setFetchMode(useWebView ? "webview" : "fetch")
    setForumCharset(useGbk ? "gbk" : "utf-8")
    setStatusMsg("抓取设置已保存")
  }

  const handleOpenWebAuth = async () => {
    setStatusMsg("")
    try {
      const authTarget = categories.find((c) => c.url)?.url
      const capturedCookie = await openAuthWebView(authTarget)
      if (capturedCookie) {
        setCookieInput(capturedCookie)
      }
      setStatusMsg("网页认证完成，可返回主页浏览")
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <NavigationStack tint="systemBlue">
      <List
        tint="systemBlue"
        navigationTitle="设置"
        navigationBarTitleDisplayMode="inline"
        toolbar={{
          cancellationAction: <Button title="关闭" action={() => dismiss()} />,
        }}
      >
        <Section header={<Text>账号与认证</Text>}>
          <Button action={handleOpenWebAuth}>
            <HStack spacing={10}>
              <Image systemName="person.badge.key.fill" foregroundStyle="systemBlue" />
              <Text foregroundStyle="systemBlue">网页认证（登录 / 年龄确认）</Text>
              <Spacer />
            </HStack>
          </Button>
          {statusMsg ? (
            <Text font="caption" foregroundStyle="secondary">
              {statusMsg}
            </Text>
          ) : null}
        </Section>

        <Section header={<Text>分类与菜单</Text>}>
          <NavigationLink
            destination={<CategoryManagePage onCategoriesChange={onCategoriesChange} />}
          >
            <HStack spacing={10}>
              <Image systemName="slider.horizontal.3" foregroundStyle="systemBlue" />
              <Text foregroundStyle="primary">分类管理（增删改 / 排序 / 填 FID）</Text>
              <Spacer />
            </HStack>
          </NavigationLink>
        </Section>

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
      </List>
    </NavigationStack>
  )
}
