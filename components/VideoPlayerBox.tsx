import { Button, HStack, Spacer, Text, VStack, VideoPlayer, useEffect, useMemo, useState } from "scripting"

interface VideoPlayerBoxProps {
  videoUrl: string
}

export function VideoPlayerBox({ videoUrl }: VideoPlayerBoxProps) {
  const [playing, setPlaying] = useState(false)
  const [copied, setCopied] = useState(false)
  const [playerError, setPlayerError] = useState("")

  const player = useMemo(() => {
    const p = new AVPlayer()
    p.setSource(videoUrl)
    p.onTimeControlStatusChanged = (status) => {
      setPlaying(status === TimeControlStatus.playing)
    }
    p.onError = (message) => {
      setPlayerError(message)
    }
    SharedAudioSession.setCategory("playback", ["mixWithOthers"]).catch(() => {})
    SharedAudioSession.setActive(true).catch(() => {})
    return p
  }, [videoUrl])

  useEffect(() => {
    return () => {
      player.dispose()
    }
  }, [player])

  const handleTogglePlay = () => {
    if (playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const handleCopyUrl = async () => {
    try {
      const pasteboard = (globalThis as Record<string, unknown>).Pasteboard as
        | { setString?: (value: string) => Promise<void> }
        | undefined
      if (pasteboard && typeof pasteboard.setString === "function") {
        await pasteboard.setString(videoUrl)
        setCopied(true)
        const dialog = (globalThis as Record<string, unknown>).Dialog as
          | { alert?: (opts: { title?: string; message: string }) => Promise<void> }
          | undefined
        if (dialog && typeof dialog.alert === "function") {
          await dialog.alert({
            title: "已复制",
            message: "视频播放地址已复制到粘贴板",
          })
        }
      }
    } catch {
      // 忽略异常
    }
  }

  return (
    <VStack alignment="leading" spacing={10}>
      <VideoPlayer player={player} frame={{ maxWidth: "infinity", height: 220 }} />
      {playerError ? (
        <Text font="caption" foregroundStyle="red">
          播放器提示：{playerError}
        </Text>
      ) : null}
      <HStack spacing={12}>
        <Button title={playing ? "暂停" : "播放"} action={handleTogglePlay} />
        <Spacer />
        <Button title={copied ? "已复制地址" : "复制视频地址"} action={handleCopyUrl} />
      </HStack>
    </VStack>
  )
}
