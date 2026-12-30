import {
  Button,
  HStack,
  Image,
  List,
  Section,
  Spacer,
  Text,
  TextField,
  VStack,
  useState,
} from "scripting"
import {
  CATEGORY_ICON_OPTIONS,
  deleteCategory,
  getCategories,
  moveCategory,
  resetCategoriesToDefault,
  upsertCategory,
} from "../services/discuz"
import type { ForumCategory } from "../types/forum"

interface CategoryManagePageProps {
  onCategoriesChange: (next: ForumCategory[]) => void
}

export function CategoryManagePage({ onCategoriesChange }: CategoryManagePageProps) {
  const [categories, setCategories] = useState<ForumCategory[]>(getCategories())
  const [editingId, setEditingId] = useState<string | undefined>(undefined)
  const [nameInput, setNameInput] = useState("")
  const [fidInput, setFidInput] = useState("")
  const [groupInput, setGroupInput] = useState("")
  const [selectedIcon, setSelectedIcon] = useState("folder.fill")
  const [msg, setMsg] = useState("")

  const resetForm = () => {
    setEditingId(undefined)
    setNameInput("")
    setFidInput("")
    setGroupInput("")
    setSelectedIcon("folder.fill")
  }

  const handleSave = () => {
    setMsg("")
    try {
      const next = upsertCategory({
        editingId,
        name: nameInput,
        fid: fidInput,
        icon: selectedIcon,
        group: groupInput,
      })
      setCategories(next)
      onCategoriesChange(next)
      setMsg(editingId ? "已更新分类" : "已添加分类")
      resetForm()
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err))
    }
  }

  const handleEdit = (item: ForumCategory) => {
    setMsg("")
    setEditingId(item.id)
    setNameInput(item.name)
    setFidInput(item.fid || (/^\d+$/.test(item.id) ? item.id : ""))
    setGroupInput(item.group || "")
    setSelectedIcon(item.icon || "folder.fill")
  }

  const handleDelete = (id: string) => {
    const next = deleteCategory(id)
    setCategories(next)
    onCategoriesChange(next)
    if (editingId === id) {
      resetForm()
    }
    setMsg("已删除分类")
  }

  const handleResetDefault = () => {
    const next = resetCategoriesToDefault()
    setCategories(next)
    onCategoriesChange(next)
    resetForm()
    setMsg("已恢复默认菜单")
  }

  const handleMove = (id: string, direction: "up" | "down") => {
    const next = moveCategory(id, direction)
    setCategories(next)
    onCategoriesChange(next)
  }

  return (
    <List
      navigationTitle="分类管理"
      navigationBarTitleDisplayMode="inline"
      toolbarVisibility={{ visibility: "hidden", bars: ["tabBar"] }}
    >
      <Section header={<Text>{editingId ? "编辑分类" : "新增分类"}</Text>}>
        <TextField
          title="分类名称"
          prompt="例如：高清原创"
          value={nameInput}
          onChanged={setNameInput}
        />
        <TextField
          title="FID"
          prompt="例如：95"
          value={fidInput}
          onChanged={setFidInput}
        />
        <TextField
          title="分组名称"
          prompt="可选，例如：综合区"
          value={groupInput}
          onChanged={setGroupInput}
        />
        <VStack alignment="leading" spacing={8}>
          <Text font="caption" foregroundStyle="secondary">
            选择图标
          </Text>
          <VStack alignment="leading" spacing={8}>
            {[0, 6].map((offset) => (
              <HStack key={offset} spacing={12}>
                {CATEGORY_ICON_OPTIONS.slice(offset, offset + 6).map((iconName) => {
                  const active = selectedIcon === iconName
                  return (
                    <Button
                      key={iconName}
                      action={() => setSelectedIcon(iconName)}
                      padding={8}
                      background={{
                        style: active ? "secondarySystemBackground" : "clear",
                        shape: { type: "rect", cornerRadius: 8 },
                      }}
                    >
                      <Image
                        systemName={iconName}
                        foregroundStyle={active ? "systemBlue" : "secondary"}
                      />
                    </Button>
                  )
                })}
              </HStack>
            ))}
          </VStack>
        </VStack>
        <HStack>
          <Button title={editingId ? "保存修改" : "添加分类"} action={handleSave} />
          <Spacer />
          {editingId ? <Button title="取消编辑" action={resetForm} /> : null}
        </HStack>
      </Section>

      {msg ? (
        <Section>
          <Text font="caption" foregroundStyle="secondary">
            {msg}
          </Text>
        </Section>
      ) : null}

      <Section header={<Text>已保存分类（共 {categories.length} 个）</Text>}>
        {categories.map((item, idx) => (
          <HStack key={item.id} spacing={8}>
            <Image systemName={item.icon || "folder.fill"} foregroundStyle="systemBlue" />
            <VStack alignment="leading" spacing={2}>
              <Text font="headline" foregroundStyle="primary">
                {item.name}
              </Text>
              <Text font="caption" foregroundStyle="secondary">
                {item.group || "默认分组"} · FID: {item.fid || (/^\d+$/.test(item.id) ? item.id : "未设置")}
              </Text>
            </VStack>
            <Spacer />
            {idx > 0 ? (
              <Button action={() => handleMove(item.id, "up")}>
                <Image systemName="arrow.up" foregroundStyle="systemBlue" />
              </Button>
            ) : null}
            {idx < categories.length - 1 ? (
              <Button action={() => handleMove(item.id, "down")}>
                <Image systemName="arrow.down" foregroundStyle="systemBlue" />
              </Button>
            ) : null}
            <Button title="编辑" action={() => handleEdit(item)} />
            <Button title="删除" foregroundStyle="red" action={() => handleDelete(item.id)} />
          </HStack>
        ))}
        <Button
          title="恢复默认菜单"
          foregroundStyle="red"
          action={handleResetDefault}
        />
      </Section>
    </List>
  )
}
