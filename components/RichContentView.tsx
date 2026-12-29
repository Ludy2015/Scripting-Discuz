import { HStack, Image, ProgressView, Text, VStack, useState } from "scripting"
import { downloadImageToTemp } from "../services/imageCache"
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
        {downloading ? <ProgressView /> : <Image systemName="photo" foregroundStyle="secondary" />}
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

        return (
          <HStack key={index} spacing={6}>
            <Image systemName="link" foregroundStyle="systemBlue" />
            <Text font="subheadline" foregroundStyle="systemBlue">
              {block.text}
            </Text>
          </HStack>
        )
      })}
    </VStack>
  )
}
