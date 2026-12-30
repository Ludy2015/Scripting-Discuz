import { Navigation, Script, Tab, TabView, useEffect, useObservable, useState } from "scripting"
import { FavoritesPage } from "./pages/FavoritesPage"
import { ForumsPage } from "./pages/ForumsPage"
import { SettingsPage } from "./pages/SettingsPage"
import { getCategories } from "./services/discuz"
import type { ForumCategory } from "./types/forum"

function RootTabView() {
  const selection = useObservable<number>(0)
  const [categories, setCategories] = useState<ForumCategory[]>(getCategories())
  const [favRefreshKey, setFavRefreshKey] = useState(0)

  useEffect(() => {
    const listener = (tabValue: number) => {
      if (tabValue === 1) {
        setFavRefreshKey((k) => k + 1)
      }
    }
    selection.subscribe(listener)
    return () => {
      selection.unsubscribe(listener)
    }
  }, [])

  return (
    <TabView selection={selection}>
      <Tab title="主页" systemImage="house.fill" value={0}>
        <ForumsPage categories={categories} />
      </Tab>
      <Tab title="收藏" systemImage="star.fill" value={1}>
        <FavoritesPage refreshTrigger={favRefreshKey} />
      </Tab>
      <Tab title="设置" systemImage="gearshape.fill" value={2}>
        <SettingsPage categories={categories} onCategoriesChange={setCategories} />
      </Tab>
    </TabView>
  )
}

async function run() {
  await Navigation.present({
    element: <RootTabView />,
    modalPresentationStyle: "fullScreen",
  })
  Script.exit()
}

run()
