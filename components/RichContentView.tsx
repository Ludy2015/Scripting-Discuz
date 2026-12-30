import { Button, HStack, Image, Navigation, ProgressView, Spacer, Text, VStack, useState } from "scripting"
import { downloadAttachmentToTemp, downloadImageToTemp } from "../services/imageCache"
import type { ContentBlock } from "../types/forum"

interface RichContentViewProps {
  blocks: ContentBlock[]
}

export function GalleryImageTile({ url }: { url: string }) {
  const [fallbackPath, setFallbackPath] = useState("")
  const [downloading, setDownloading] = useState(false)
  const [failed, setFailed] = useState(false)

  const handleError = () => {
    if (downloading || fallbackPath || failed) return
    setDownloading(true)
    downloadImageToTemp(url)
      .then((path) => setFallbackPath(path))
      .catch(() => setFailed(true))
      .finally(() => setDownloading(false))
  }

  const handleOpenPreview = async () => {
    try {
      const localPath = fallbackPath || (await downloadImageToTemp(url).catch(() => ""))
      const ql = (globalThis as Record<string, unknown>).QuickLook as
        | { previewImage?: (img: unknown, fullscreen?: boolean) => Promise<void> }
        | undefined
      const uiImageApi = (globalThis as Record<string, unknown>).UIImage as
        | { fromFile?: (p: string) => unknown }
        | undefined

      if (localPath && ql?.previewImage && uiImageApi?.fromFile) {
        const uiImg = uiImageApi.fromFile(localPath)
        if (uiImg) {
          await ql.previewImage(uiImg, true)
          return
        }
      }

      await Navigation.present({
        element: <ImagePreviewModal url={url} filePath={localPath || undefined} />,
        modalPresentationStyle: "fullScreen",
      })
    } catch {
      await Navigation.present({
        element: <ImagePreviewModal url={url} filePath={fallbackPath || undefined} />,
        modalPresentationStyle: "fullScreen",
      })
    }
  }

  if (fallbackPath) {
    return (
      <Button action={handleOpenPreview}>
        <Image
          filePath={fallbackPath}
          resizable
          scaleToFit
          frame={{ maxWidth: "infinity" }}
          clipShape={{ type: "rect", cornerRadius: 4 }}
        />
      </Button>
    )
  }

  if (failed) {
    return (
      <VStack
        frame={{ maxWidth: "infinity", height: 120 }}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 4 } }}
      >
        <Spacer />
        <HStack>
          <Spacer />
          <Image
            systemName="photo"
            foregroundStyle="secondary"
            resizable
            scaleToFit
            frame={{ width: 22, height: 22 }}
          />
          <Spacer />
        </HStack>
        <Spacer />
      </VStack>
    )
  }

  return (
    <Button action={handleOpenPreview}>
      <Image
        imageUrl={url}
        placeholder={
          <VStack
            frame={{ maxWidth: "infinity", height: 120 }}
            background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 4 } }}
          >
            <Spacer />
            <HStack>
              <Spacer />
              <ProgressView />
              <Spacer />
            </HStack>
            <Spacer />
          </VStack>
        }
        resizable
        scaleToFit
        frame={{ maxWidth: "infinity" }}
        clipShape={{ type: "rect", cornerRadius: 4 }}
        onError={handleError}
      />
    </Button>
  )
}

function ImagePreviewModal({ url, filePath }: { url: string; filePath?: string }) {
  const dismiss = Navigation.useDismiss()

  return (
    <VStack
      spacing={12}
      padding={16}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background="black"
    >
      <HStack>
        <Spacer />
        <Button title="关闭" foregroundStyle="white" action={() => dismiss()} />
      </HStack>
      <Spacer />
      {filePath ? (
        <Image
          filePath={filePath}
          resizable
          scaleToFit
          frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
        />
      ) : (
        <Image
          imageUrl={url}
          placeholder={<ProgressView />}
          resizable
          scaleToFit
          frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
        />
      )}
      <Spacer />
    </VStack>
  )
}

function RemoteImageBlock({ url, alt }: { url: string; alt?: string }) {
  const [fallbackPath, setFallbackPath] = useState("")
  const [downloading, setDownloading] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  const triggerFallbackDownload = (nativeErr?: unknown) => {
    if (downloading || fallbackPath || errorMsg) return
    setDownloading(true)
    downloadImageToTemp(url)
      .then((path) => {
        setFallbackPath(path)
      })
      .catch((err) => {
        const fetchErr = err instanceof Error ? err.message : String(err)
        const rawErr = nativeErr ? ` | 原生:${String(nativeErr)}` : ""
        setErrorMsg(`${fetchErr}${rawErr}`)
      })
      .finally(() => {
        setDownloading(false)
      })
  }

  const handleOpenPreview = async () => {
    try {
      const localPath = fallbackPath || (await downloadImageToTemp(url).catch(() => ""))
      const ql = (globalThis as Record<string, unknown>).QuickLook as
        | { previewImage?: (img: unknown, fullscreen?: boolean) => Promise<void> }
        | undefined
      const uiImageApi = (globalThis as Record<string, unknown>).UIImage as
        | { fromFile?: (p: string) => unknown }
        | undefined

      if (localPath && ql?.previewImage && uiImageApi?.fromFile) {
        const uiImg = uiImageApi.fromFile(localPath)
        if (uiImg) {
          await ql.previewImage(uiImg, true)
          return
        }
      }

      await Navigation.present({
        element: <ImagePreviewModal url={url} filePath={localPath || undefined} />,
        modalPresentationStyle: "fullScreen",
      })
    } catch {
      await Navigation.present({
        element: <ImagePreviewModal url={url} filePath={fallbackPath || undefined} />,
        modalPresentationStyle: "fullScreen",
      })
    }
  }

  if (fallbackPath) {
    return (
      <Button action={handleOpenPreview}>
        <HStack frame={{ maxWidth: "infinity" }}>
          <Spacer />
          <Image
            filePath={fallbackPath}
            resizable
            scaleToFit
            frame={{ maxWidth: 340, height: 220 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
          />
          <Spacer />
        </HStack>
      </Button>
    )
  }

  if (downloading || errorMsg) {
    return (
      <HStack
        spacing={8}
        padding={10}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
      >
        {downloading ? (
          <ProgressView />
        ) : (
          <Image
            systemName="photo"
            foregroundStyle="secondary"
            resizable
            scaleToFit
            frame={{ width: 16, height: 16 }}
          />
        )}
        <VStack alignment="leading" spacing={2}>
          <Text font="subheadline" foregroundStyle="primary">
            {downloading ? "正在下载图片..." : `${alt || "图片加载失败"} (${errorMsg})`}
          </Text>
          <Text font="caption" foregroundStyle="secondary">
            {url}
          </Text>
        </VStack>
      </HStack>
    )
  }

  return (
    <Button action={handleOpenPreview}>
      <HStack frame={{ maxWidth: "infinity" }}>
        <Spacer />
        <Image
          imageUrl={url}
          placeholder={<ProgressView />}
          resizable
          scaleToFit
          frame={{ maxWidth: 340, height: 220 }}
          clipShape={{ type: "rect", cornerRadius: 8 }}
          onError={(err) => triggerFallbackDownload(err)}
        />
        <Spacer />
      </HStack>
    </Button>
  )
}

function AttachmentLinkBlock({ text, url }: { text: string; url: string }) {
  const [showUrl, setShowUrl] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [status, setStatus] = useState("")

  const handleDownload = async () => {
    setShowUrl(true)
    if (downloading) return
    setDownloading(true)
    setStatus("")
    try {
      const result = await downloadAttachmentToTemp(url, text)
      if (result.openedInBrowser) {
        setStatus("已在内置浏览器打开，也可复制上方地址")
        return
      }
      const shareSheet = (globalThis as Record<string, unknown>).ShareSheet as
        | { present?: (items: unknown[]) => Promise<boolean> }
        | undefined
      if (result.filePath && shareSheet && typeof shareSheet.present === "function") {
        await shareSheet.present([result.filePath])
        setStatus("已导出文件")
      } else if (result.filePath) {
        setStatus(`已缓存到: ${result.filePath}`)
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err))
    } finally {
      setDownloading(false)
    }
  }

  const handleCopyUrl = async () => {
    try {
      const pasteboard = (globalThis as Record<string, unknown>).Pasteboard as
        | { setString?: (value: string) => Promise<void> }
        | undefined
      if (pasteboard && typeof pasteboard.setString === "function") {
        await pasteboard.setString(url)
        setStatus("已复制文件地址")
      } else {
        setStatus("当前环境不支持 Pasteboard")
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <VStack
      alignment="leading"
      spacing={6}
      padding={10}
      background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
    >
      <HStack spacing={8}>
        <Image
          systemName="doc.fill"
          foregroundStyle="systemBlue"
          resizable
          scaleToFit
          frame={{ width: 16, height: 16 }}
        />
        <Text font="subheadline" foregroundStyle="primary">
          {text}
        </Text>
        <Spacer />
        {downloading ? <ProgressView /> : <Button title="下载" action={handleDownload} />}
      </HStack>
      {showUrl ? (
        <VStack alignment="leading" spacing={4}>
          <Text font="caption" foregroundStyle="secondary">
            {url}
          </Text>
          <HStack>
            <Button title="复制地址" action={handleCopyUrl} />
            <Spacer />
          </HStack>
        </VStack>
      ) : null}
      {status ? (
        <Text font="caption" foregroundStyle="secondary">
          {status}
        </Text>
      ) : null}
    </VStack>
  )
}

function MagnetLinkBlock({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopyMagnet = async () => {
    try {
      const pasteboard = (globalThis as Record<string, unknown>).Pasteboard as
        | { setString?: (value: string) => Promise<void> }
        | undefined
      if (pasteboard && typeof pasteboard.setString === "function") {
        await pasteboard.setString(url)
        setCopied(true)
        const dialog = (globalThis as Record<string, unknown>).Dialog as
          | { alert?: (opts: { title?: string; message: string }) => Promise<void> }
          | undefined
        if (dialog && typeof dialog.alert === "function") {
          await dialog.alert({
            title: "已复制",
            message: "磁力链接已复制到粘贴板，可直接去下载",
          })
        }
      }
    } catch {
      // 忽略异常
    }
  }

  return (
    <Button action={handleCopyMagnet}>
      <VStack
        alignment="leading"
        spacing={6}
        padding={12}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 10 } }}
      >
        <HStack spacing={8}>
          <Image
            systemName="link.circle.fill"
            foregroundStyle="systemOrange"
            resizable
            scaleToFit
            frame={{ width: 18, height: 18 }}
          />
          <Text font="headline" foregroundStyle="systemOrange">
            {copied ? "磁力链接（已复制）" : "磁力链接（点击复制）"}
          </Text>
          <Spacer />
          <Text font="caption" foregroundStyle="systemBlue">
            复制
          </Text>
        </HStack>
        <Text font="caption" foregroundStyle="systemBlue">
          {url}
        </Text>
      </VStack>
    </Button>
  )
}

export function ContentBlockRow({ block }: { block: ContentBlock }) {
  if (block.type === "text") {
    return (
      <Text font="body" foregroundStyle="primary">
        {block.text}
      </Text>
    )
  }

  if (block.type === "quote") {
    return (
      <VStack
        alignment="leading"
        spacing={4}
        padding={10}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
      >
        <Text font="caption" foregroundStyle="secondary">
          引用
        </Text>
        <Text font="subheadline" foregroundStyle="secondary">
          {block.text}
        </Text>
      </VStack>
    )
  }

  if (block.type === "code") {
    return (
      <VStack
        alignment="leading"
        padding={10}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
      >
        <Text font="caption" foregroundStyle="primary">
          {block.text}
        </Text>
      </VStack>
    )
  }

  if (block.type === "image") {
    return <RemoteImageBlock url={block.url} alt={block.alt} />
  }

  if (block.type === "magnet") {
    return <MagnetLinkBlock url={block.url} />
  }

  return <AttachmentLinkBlock text={block.text} url={block.url} />
}

export function RichContentView({ blocks }: RichContentViewProps) {
  return (
    <VStack alignment="leading" spacing={12}>
      {blocks.map((block, index) => (
        <ContentBlockRow key={index} block={block} />
      ))}
    </VStack>
  )
}
