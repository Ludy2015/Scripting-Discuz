import {
  Button,
  HStack,
  List,
  Navigation,
  NavigationLink,
  NavigationStack,
  Section,
  Spacer,
  Text,
  VStack,
  useEffect,
  useState,
} from "scripting"
import { getFavorites, removeFavoriteThread } from "../services/discuz"
import type { FavoriteThread } from "../types/forum"
import { ThreadDetailPage } from "./ThreadDetailPage"

interface FavoritesPageProps {
  refreshTrigger?: number
}

export function FavoritesPage({ refreshTrigger }: FavoritesPageProps) {
  const dismiss = Navigation.useDismiss()
  const [favorites, setFavorites] = useState<FavoriteThread[]>(getFavorites())

  const reloadFavorites = async () => {
    setFavorites(getFavorites())
  }

  useEffect(() => {
    setFavorites(getFavorites())
  }, [refreshTrigger])

  const handleRemove = (tid: string) => {
    setFavorites(removeFavoriteThread(tid))
  }

  return (
    <NavigationStack tint="systemBlue">
      <List
        tint="systemBlue"
        navigationTitle="收藏"
        navigationBarTitleDisplayMode="inline"
        refreshable={reloadFavorites}
        toolbar={{
          cancellationAction: <Button title="关闭" action={() => dismiss()} />,
          topBarTrailing: <Button title="刷新" action={reloadFavorites} />,
        }}
      >
        {favorites.length === 0 ? (
          <Section>
            <Text font="subheadline" foregroundStyle="secondary">
              暂无收藏，可在帖子详情页右上角点击星标收藏。
            </Text>
          </Section>
        ) : (
          <Section header={<Text>共 {favorites.length} 个收藏</Text>}>
            {favorites.map((item) => (
              <NavigationLink
                key={item.tid}
                destination={
                  <ThreadDetailPage
                    tid={item.tid}
                    initialTitle={item.title}
                    threadUrl={item.url}
                    isVideo={item.isVideo}
                    isImageGallery={item.isImageGallery}
                  />
                }
              >
                <VStack alignment="leading" spacing={6} padding={{ vertical: 4 }}>
                  <HStack spacing={8}>
                    <Text font="headline" foregroundStyle="primary">
                      {item.title}
                    </Text>
                    <Spacer />
                    <Button
                      title="取消"
                      foregroundStyle="red"
                      action={() => handleRemove(item.tid)}
                    />
                  </HStack>
                  <HStack spacing={8}>
                    <Text font="caption" foregroundStyle="secondary">
                      发帖人: {item.author}
                    </Text>
                    <Spacer />
                    <Text font="caption" foregroundStyle="secondary">
                      {item.time || "未知时间"}
                    </Text>
                  </HStack>
                </VStack>
              </NavigationLink>
            ))}
          </Section>
        )}
      </List>
    </NavigationStack>
  )
}
