import { Button, HStack, Image, ProgressView, Spacer, Text, VStack, useState } from "scripting"
import { downloadAttachmentToTemp, downloadImageToTemp } from "../services/imageCache"
import type { ContentBlock } from "../types/forum"

interface RichContentViewProps {
  blocks: ContentBlock[]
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

  if (fallbackPath) {
    return (
      <Image
        filePath={fallbackPath}
        resizable
        scaleToFit
        frame={{ maxWidth: 340, height: 220 }}
        clipShape={{ type: "rect", cornerRadius: 8 }}
      />
    )
  }

  if (downloading || errorMsg) {
    return (
      <HStack
        spacing={8}
        padding={10}
        background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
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
    <Image
      imageUrl={url}
      placeholder={<ProgressView />}
      resizable
      scaleToFit
      frame={{ maxWidth: 340, height: 220 }}
      clipShape={{ type: "rect", cornerRadius: 8 }}
      onError={(err) => triggerFallbackDownload(err)}
    />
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
      background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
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

export function RichContentView({ blocks }: RichContentViewProps) {
  return (
    <VStack alignment="leading" spacing={10}>
      {blocks.map((block, index) => {
        if (block.type === "text") {
          return (
            <Text key={index} font="body" foregroundStyle="primary">
              {block.text}
            </Text>
          )
        }

        if (block.type === "quote") {
          return (
            <HStack
              key={index}
              spacing={8}
              padding={10}
              background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
            >
              <VStack alignment="leading" spacing={4}>
                <Text font="caption" foregroundStyle="secondary">
                  引用
                </Text>
                <Text font="subheadline" foregroundStyle="secondary">
                  {block.text}
                </Text>
              </VStack>
            </HStack>
          )
        }

        if (block.type === "code") {
          return (
            <VStack
              key={index}
              alignment="leading"
              padding={10}
              background={{ style: "secondarySystemBackground", shape: { type: "rect", cornerRadius: 8 } }}
            >
              <Text font="caption" foregroundStyle="primary">
                {block.text}
              </Text>
            </VStack>
          )
        }

        if (block.type === "image") {
          return <RemoteImageBlock key={index} url={block.url} alt={block.alt} />
        }

        return <AttachmentLinkBlock key={index} text={block.text} url={block.url} />
      })}
    </VStack>
  )
}
