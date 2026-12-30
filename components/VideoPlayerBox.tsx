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
  const [statusTip, setStatusTip] = useState("")
  const [playerError, setPlayerError] = useState("")

  const player = useMemo(() => {
    const p = new AVPlayer()
    p.setSource(videoUrl)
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

  const copyVideoUrl = async () => {
    try {
      const pasteboard = (globalThis as Record<string, unknown>).Pasteboard as
        | { setString?: (value: string) => Promise<void> }
        | undefined
      if (pasteboard && typeof pasteboard.setString === "function") {
        await pasteboard.setString(videoUrl)
        setStatusTip("已复制播放地址到粘贴板")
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
      await copyVideoUrl()
      setStatusTip(`未检测到 ${playerName}，已自动复制播放地址`)
    } catch {
      await copyVideoUrl()
    }
  }

  const handleOpenExternalPicker = async () => {
    setStatusTip("")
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
      await copyVideoUrl()
      return
    }

    const idx = await dialog.actionSheet({
      title: "选择外部播放器",
      cancelButton: true,
      actions: [
        ...EXTERNAL_PLAYERS.map((item) => ({ label: item.name })),
        { label: "复制视频地址" },
      ],
    })

    if (idx === null || idx === undefined) return
    if (idx >= 0 && idx < EXTERNAL_PLAYERS.length) {
      const target = EXTERNAL_PLAYERS[idx]
      await handleOpenExternalPlayer(target.name, target.buildUrl(videoUrl))
      return
    }
    if (idx === EXTERNAL_PLAYERS.length) {
      await copyVideoUrl()
    }
  }

  return (
    <VStack alignment="leading" spacing={10}>
      <VideoPlayer
        player={player}
        frame={{ maxWidth: "infinity", height: 220 }}
        clipShape={{ type: "rect", cornerRadius: 10 }}
      />
      {playerError ? (
        <Text font="caption" foregroundStyle="red">
          播放器提示：{playerError}
        </Text>
      ) : null}
      <HStack>
        <Spacer />
        <Button title="外部播放器播放" action={handleOpenExternalPicker} />
        <Spacer />
      </HStack>
      {statusTip ? (
        <HStack>
          <Spacer />
          <Text font="caption" foregroundStyle="secondary">
            {statusTip}
          </Text>
          <Spacer />
        </HStack>
      ) : null}
    </VStack>
  )
}
