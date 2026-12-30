import { Button, HStack, Image, Navigation, ProgressView, Spacer, Text, VStack, useState } from "scripting"
import { downloadAttachmentToTemp, downloadImageToTemp } from "../services/imageCache"
import type { ContentBlock } from "../types/forum"

interface RichContentViewProps {
  blocks: ContentBlock[]
}

function GalleryPreviewModal({
  urls,
  initialIndex,
}: {
  urls: string[]
  initialIndex: number
}) {
  const dismiss = Navigation.useDismiss()
  const [index, setIndex] = useState(initialIndex)
  const [saving, setSaving] = useState(false)
  const [tip, setTip] = useState("")
  const currentUrl = urls[index] || ""

  const handleSaveToPhotos = async () => {
    if (saving || !currentUrl) return
    setSaving(true)
    setTip("")
    try {
      const localPath = await downloadImageToTemp(currentUrl)
      const photos = (globalThis as Record<string, unknown>).Photos as
        | { savePhoto?: (path: string) => Promise<boolean> }
        | undefined
      if (photos && typeof photos.savePhoto === "function") {
        const ok = await photos.savePhoto(localPath)
        setTip(ok ? "已保存到相册" : "保存失败（请检查相册权限）")
      } else {
        setTip("当前环境不支持 Photos.savePhoto")
      }
    } catch (err) {
      setTip(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const handleQuickLookSlide = async () => {
    setTip("正在准备滑动预览...")
    try {
      const ordered = [...urls.slice(index), ...urls.slice(0, index)]
      const paths = await Promise.all(ordered.map((u) => downloadImageToTemp(u).catch(() => "")))
      const validPaths = paths.filter(Boolean)
      const ql = (globalThis as Record<string, unknown>).QuickLook as
        | { previewURLs?: (fileUrls: string[], fullscreen?: boolean) => Promise<void> }
        | undefined
      if (validPaths.length > 0 && ql && typeof ql.previewURLs === "function") {
        setTip("")
        await ql.previewURLs(validPaths, true)
      } else {
        setTip("当前环境不支持多图滑动预览")
      }
    } catch (err) {
      setTip(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <VStack
      spacing={12}
      padding={16}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background="black"
    >
      <HStack spacing={12}>
        <Button title="关闭" foregroundStyle="white" action={() => dismiss()} />
        <Spacer />
        <Text font="subheadline" foregroundStyle="white">
          {index + 1} / {urls.length}
        </Text>
        <Spacer />
        <Button
          title={saving ? "保存中..." : "存到相册"}
          foregroundStyle="white"
          action={handleSaveToPhotos}
        />
      </HStack>

      <Spacer />
      <Image
        key={currentUrl}
        imageUrl={currentUrl}
        placeholder={<ProgressView />}
        resizable
        scaleToFit
        frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      />
      <Spacer />

      {tip ? (
        <Text font="caption" foregroundStyle="white">
          {tip}
        </Text>
      ) : null}

      <HStack spacing={16}>
        <Button
          title="上一张"
          foregroundStyle={index > 0 ? "white" : "gray"}
          action={() => {
            if (index > 0) {
              setTip("")
              setIndex(index - 1)
            }
          }}
        />
        <Spacer />
        <Button title="滑动预览" foregroundStyle="white" action={handleQuickLookSlide} />
        <Spacer />
        <Button
          title="下一张"
          foregroundStyle={index < urls.length - 1 ? "white" : "gray"}
          action={() => {
            if (index < urls.length - 1) {
              setTip("")
              setIndex(index + 1)
            }
          }}
        />
      </HStack>
    </VStack>
  )
}

export async function openGalleryPreview(urls: string[], startIndex: number): Promise<void> {
  await Navigation.present({
    element: <GalleryPreviewModal urls={urls} initialIndex={startIndex} />,
    modalPresentationStyle: "fullScreen",
  })
}

export function GalleryImageTile({
  url,
  onPress,
}: {
  url: string
  onPress: () => void
}) {
  const [fallbackPath, setFallbackPath] = useState("")
  const [failed, setFailed] = useState(false)

  const handleError = () => {
    if (fallbackPath || failed) return
    downloadImageToTemp(url)
      .then((path) => setFallbackPath(path))
      .catch(() => setFailed(true))
  }

  return (
    <Button action={onPress}>
      <VStack
        frame={{ maxWidth: "infinity" }}
        background={{ style: "tertiarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
        clipShape={{ type: "rect", cornerRadius: 8 }}
      >
        {fallbackPath ? (
          <Image
            filePath={fallbackPath}
            resizable
            scaleToFit
            frame={{ maxWidth: "infinity", height: 180 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
          />
        ) : !failed ? (
          <Image
            imageUrl={url}
            placeholder={
              <VStack frame={{ maxWidth: "infinity", height: 180 }}>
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
            frame={{ maxWidth: "infinity", height: 180 }}
            clipShape={{ type: "rect", cornerRadius: 8 }}
            onError={handleError}
          />
        ) : (
          <VStack frame={{ maxWidth: "infinity", height: 180 }}>
            <Spacer />
            <HStack>
              <Spacer />
              <Image
                systemName="photo"
                foregroundStyle="secondary"
                resizable
                scaleToFit
                frame={{ width: 24, height: 24 }}
              />
              <Spacer />
            </HStack>
            <Spacer />
          </VStack>
        )}
      </VStack>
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
