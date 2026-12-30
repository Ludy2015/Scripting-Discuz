import { Navigation, Script, Tab, TabView, useObservable, useState } from "scripting"
import { ForumsPage } from "./pages/ForumsPage"
import { SettingsPage } from "./pages/SettingsPage"
import { getCategories } from "./services/discuz"
import type { ForumCategory } from "./types/forum"

function RootTabView() {
  const selection = useObservable<number>(0)
  const [categories, setCategories] = useState<ForumCategory[]>(getCategories())

  return (
    <TabView selection={selection}>
      <Tab title="主页" systemImage="house.fill" value={0}>
        <ForumsPage categories={categories} />
      </Tab>
      <Tab title="设置" systemImage="gearshape.fill" value={1}>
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
