import { Navigation, Script } from "scripting"
import { ForumsPage } from "./pages/ForumsPage"

async function run() {
  await Navigation.present(<ForumsPage />)
  Script.exit()
}

run()
