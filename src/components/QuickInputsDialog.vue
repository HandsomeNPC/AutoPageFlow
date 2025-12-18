<template>
  <el-dialog
      v-model="visible"
      title="快捷语句设置"
      width="600px"
      @close="handleClose"
  >
    <div class="quick-inputs-container">
      <!-- 添加新快捷语句 -->
      <div class="add-section">
        <el-input
            v-model="newInput.name"
            placeholder="快捷语句名称"
            class="name-input"
            maxlength="20"
            show-word-limit
        />
        <el-input
            v-model="newInput.content"
            placeholder="输入语句内容"
            class="content-input"
            type="textarea"
            :rows="2"
            maxlength="200"
            show-word-limit
        />
        <el-button
            type="primary"
            @click="addQuickInput"
            :disabled="!newInput.name.trim() || !newInput.content.trim()"
        >
          添加
        </el-button>
      </div>

      <!-- 快捷语句列表 -->
      <div class="list-section">
        <div class="list-header">
          <span>已配置的快捷语句</span>
          <span class="count">{{ quickInputs.length }} 条</span>
        </div>

        <div v-if="quickInputs.length === 0" class="empty-state">
          <el-empty description="暂无快捷语句，请添加常用语句"/>
        </div>

        <div v-else class="quick-inputs-list">
          <div
              v-for="(item, index) in quickInputs"
              :key="item.id"
              class="quick-input-item"
          >
            <div class="item-content">
              <div class="item-name">{{ item.name }}</div>
              <div class="item-text" :title="item.content">
                {{ truncateText(item.content, 50) }}
              </div>
            </div>
            <div class="item-actions">
              <el-button
                  size="small"
                  @click="editQuickInput(item)"
              >
                编辑
              </el-button>
              <el-button
                  size="small"
                  type="danger"
                  @click="deleteQuickInput(item.id)"
              >
                删除
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部按钮 -->
    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
    </template>
  </el-dialog>

  <!-- 编辑快捷语句弹框 -->
  <el-dialog
      v-model="editDialogVisible"
      title="编辑快捷语句"
      width="500px"
  >
    <el-form :model="editingItem" label-width="80px">
      <el-form-item label="名称">
        <el-input
            v-model="editingItem.name"
            placeholder="快捷语句名称"
            maxlength="20"
            show-word-limit
        />
      </el-form-item>
      <el-form-item label="内容">
        <el-input
            v-model="editingItem.content"
            placeholder="输入语句内容"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="saveEdit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import {onMounted, ref, toRefs, watch} from 'vue'

interface QuickInput {
  id: string
  name: string
  content: string
}

// Props
interface Props {
  modelValue: boolean
}

const props = defineProps<Props>()

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

// 响应式数据
const visible = ref(false)
const quickInputs = ref<QuickInput[]>([])
const newInput = ref<QuickInput>({id: '', name: '', content: ''})
const editingItem = ref<QuickInput>({id: '', name: '', content: ''})
const editDialogVisible = ref(false)

// 监听外部显示控制
const {modelValue} = toRefs(props)
watch(modelValue, (newVal) => {
  visible.value = newVal
  if (newVal) {
    loadQuickInputs()
  }
})

// 监听内部显示控制
watch(visible, (newVal) => {
  emit('update:modelValue', newVal)
})

// 生成唯一ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

// 截断文本
const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) {
    return text
  }
  return text.substring(0, maxLength) + '...'
}

// 从本地存储加载快捷语句
const loadQuickInputs = () => {
  try {
    const saved = localStorage.getItem('autopageflow-quick-inputs')
    if (saved) {
      quickInputs.value = JSON.parse(saved)
    }
  } catch (error) {
    console.error('Failed to load quick inputs:', error)
    quickInputs.value = []
  }
}

// 保存快捷语句到本地存储
const saveToStorage = () => {
  try {
    localStorage.setItem('autopageflow-quick-inputs', JSON.stringify(quickInputs.value))
  } catch (error) {
    console.error('Failed to save quick inputs:', error)
  }
}

// 添加快捷语句
const addQuickInput = () => {
  if (!newInput.value.name.trim() || !newInput.value.content.trim()) {
    return
  }

  const item: QuickInput = {
    id: generateId(),
    name: newInput.value.name.trim(),
    content: newInput.value.content.trim()
  }

  quickInputs.value.push(item)
  newInput.value = {id: '', name: '', content: ''}
  // 自动保存
  saveToStorage()
}

// 编辑快捷语句
const editQuickInput = (item: QuickInput) => {
  editingItem.value = {...item}
  editDialogVisible.value = true
}

// 保存编辑
const saveEdit = () => {
  if (!editingItem.value.name.trim() || !editingItem.value.content.trim()) {
    return
  }

  const index = quickInputs.value.findIndex(item => item.id === editingItem.value.id)
  if (index !== -1) {
    quickInputs.value[index] = {
      ...editingItem.value,
      name: editingItem.value.name.trim(),
      content: editingItem.value.content.trim()
    }
    // 自动保存
    saveToStorage()
  }

  editDialogVisible.value = false
  editingItem.value = {id: '', name: '', content: ''}
}

// 删除快捷语句
const deleteQuickInput = (id: string) => {
  quickInputs.value = quickInputs.value.filter(item => item.id !== id)
  // 自动保存
  saveToStorage()
}

// 关闭弹框
const handleClose = () => {
  visible.value = false
  newInput.value = {id: '', name: '', content: ''}
  editingItem.value = {id: '', name: '', content: ''}
}

// 组件挂载时加载快捷语句
onMounted(() => {
  loadQuickInputs()
})
</script>

<style scoped>
.quick-inputs-container {
  max-height: 500px;
  overflow-y: auto;
}

.add-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
}

.name-input {
  max-width: 200px;
}

.content-input {
  resize: none;
}

.list-section {
  border-top: 1px solid #e5e7eb;
  padding-top: 16px;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  font-weight: 500;
  color: #374151;
}

.count {
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 12px;
}

.empty-state {
  padding: 32px 0;
}

.quick-inputs-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-input-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px 16px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  transition: border-color 0.2s;
}

.quick-input-item:hover {
  border-color: #667eea;
}

.item-content {
  flex: 1;
  margin-right: 12px;
}

.item-name {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
}

.item-text {
  color: #6b7280;
  font-size: 14px;
  line-height: 1.4;
  word-break: break-word;
}

.item-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
</style>
