import { Button, HStack, Spacer, Text, VStack, VideoPlayer, useEffect, useMemo, useState } from "scripting"

interface VideoPlayerBoxProps {
  videoUrl: string
}

const EXTERNAL_PLAYERS: { name: string; buildUrl: (videoUrl: string) => string }[] = [
  { name: "Infuse", buildUrl: (u) => `infuse://x-callback-url/play?url=${encodeURIComponent(u)}` },
  { name: "VLC", buildUrl: (u) => `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(u)}` },
  { name: "nPlayer", buildUrl: (u) => `nplayer-${u}` },
  { name: "VidHub", buildUrl: (u) => `open-vidhub://x-callback-url/open?url=${encodeURIComponent(u)}` },
  { name: "SenPlayer", buildUrl: (u) => `senplayer://x-callback-url/play?url=${encodeURIComponent(u)}` },
]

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

  const copyVideoUrl = async (silent = false) => {
    try {
      const pasteboard = (globalThis as Record<string, unknown>).Pasteboard as
        | { setString?: (value: string) => Promise<void> }
        | undefined
      if (pasteboard && typeof pasteboard.setString === "function") {
        await pasteboard.setString(videoUrl)
        setCopied(true)
        if (!silent) {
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
      }
    } catch {
      // 忽略异常
    }
  }

  const handleOpenExternalPlayer = async (playerName: string, schemeUrl: string) => {
    try {
      const safari = (globalThis as Record<string, unknown>).Safari as
        | { openURL?: (url: string) => Promise<boolean> }
        | undefined
      if (safari && typeof safari.openURL === "function") {
        const opened = await safari.openURL(schemeUrl)
        if (opened) return
      }
      await copyVideoUrl(true)
      const dialog = (globalThis as Record<string, unknown>).Dialog as
        | { alert?: (opts: { title?: string; message: string }) => Promise<void> }
        | undefined
      if (dialog && typeof dialog.alert === "function") {
        await dialog.alert({
          title: `未打开 ${playerName}`,
          message: "可能未安装该播放器，已自动复制视频播放地址到粘贴板",
        })
      }
    } catch {
      await copyVideoUrl(false)
    }
  }

  const handlePlayAction = async () => {
    if (playing) {
      player.pause()
      return
    }

    const dialog = (globalThis as Record<string, unknown>).Dialog as
      | {
          actionSheet?: (opts: {
            title: string
            message?: string
            cancelButton?: boolean
            actions: Array<{ label: string; destructive?: boolean }>
          }) => Promise<number | null>
        }
      | undefined

    if (!dialog || typeof dialog.actionSheet !== "function") {
      player.play()
      return
    }

    const idx = await dialog.actionSheet({
      title: "选择播放方式",
      cancelButton: true,
      actions: [
        { label: "内置播放器播放" },
        ...EXTERNAL_PLAYERS.map((item) => ({ label: item.name })),
        { label: "复制视频地址" },
      ],
    })

    if (idx === null || idx === undefined) return
    if (idx === 0) {
      player.play()
      return
    }
    const extIdx = idx - 1
    if (extIdx >= 0 && extIdx < EXTERNAL_PLAYERS.length) {
      const target = EXTERNAL_PLAYERS[extIdx]
      await handleOpenExternalPlayer(target.name, target.buildUrl(videoUrl))
      return
    }
    if (idx === EXTERNAL_PLAYERS.length + 1) {
      await copyVideoUrl(false)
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
        <Button title={playing ? "暂停" : "播放"} action={handlePlayAction} />
        <Spacer />
        <Button title={copied ? "已复制地址" : "复制视频地址"} action={() => copyVideoUrl(false)} />
      </HStack>
    </VStack>
  )
}
