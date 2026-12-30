import {
  HStack,
  Image,
  List,
  NavigationLink,
  Section,
  Spacer,
  Text,
} from "scripting"
import type { ForumCategory } from "../types/forum"
import { ThreadListPage } from "./ThreadListPage"

interface GroupSubPageProps {
  groupName: string
  items: ForumCategory[]
}

export function GroupSubPage({ groupName, items }: GroupSubPageProps) {
  return (
    <List
      navigationTitle={groupName}
      navigationBarTitleDisplayMode="inline"
      toolbarVisibility={{ visibility: "hidden", bars: ["tabBar"] }}
    >
      <Section header={<Text>版块列表</Text>}>
        {items.map((category) => (
          <NavigationLink
            key={category.id}
            destination={<ThreadListPage category={category} />}
          >
            <HStack spacing={10}>
              <Image systemName={category.icon || "folder.fill"} foregroundStyle="systemBlue" />
              <Text font="headline" foregroundStyle="primary">
                {category.name}
              </Text>
              <Spacer />
            </HStack>
          </NavigationLink>
        ))}
      </Section>
    </List>
  )
}
