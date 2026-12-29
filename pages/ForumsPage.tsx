import {
  Button,
  HStack,
  Image,
  List,
  Navigation,
  NavigationLink,
  NavigationStack,
  Section,
  Spacer,
  Text,
} from "scripting"
import type { ForumCategory } from "../types/forum"
import { GroupSubPage } from "./GroupSubPage"

interface ForumsPageProps {
  categories: ForumCategory[]
}

export function ForumsPage({ categories }: ForumsPageProps) {
  const dismiss = Navigation.useDismiss()

  const groupedList: { groupName: string; items: ForumCategory[]; icon: string }[] = []
  const groupIndexMap = new Map<string, number>()

  for (const cat of categories) {
    const groupName = cat.group || "默认分组"
    const idx = groupIndexMap.get(groupName)
    if (idx === undefined) {
      groupIndexMap.set(groupName, groupedList.length)
      groupedList.push({
        groupName,
        items: [cat],
        icon: cat.icon || "folder.fill",
      })
    } else {
      groupedList[idx].items.push(cat)
    }
  }

  return (
    <NavigationStack tint="systemBlue">
      <List
        tint="systemBlue"
        navigationTitle="主页"
        navigationBarTitleDisplayMode="inline"
        toolbar={{
          cancellationAction: <Button title="关闭" action={() => dismiss()} />,
        }}
      >
        <Section header={<Text>论坛分区</Text>}>
          {groupedList.map((group) => (
            <NavigationLink
              key={group.groupName}
              destination={<GroupSubPage groupName={group.groupName} items={group.items} />}
            >
              <HStack spacing={10}>
                <Image systemName={group.icon} foregroundStyle="systemBlue" />
                <Text font="headline" foregroundStyle="primary">
                  {group.groupName}
                </Text>
                <Spacer />
                <Text font="caption" foregroundStyle="secondary">
                  {group.items.length} 个版块
                </Text>
              </HStack>
            </NavigationLink>
          ))}
        </Section>
      </List>
    </NavigationStack>
  )
}
