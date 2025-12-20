<template>
  <el-dialog
      v-model="dialogVisible"
      title="快捷输入管理"
      width="90%"
      @close="handleClose"
  >
    <div class="management-container">
      <div class="toolbar">
        <el-button type="primary" @click="handleAdd">
          <el-icon>
            <Plus/>
          </el-icon>
          新建快捷输入
        </el-button>
      </div>

      <el-table :data="quickInputList" border style="width: 100%; margin-top: 16px;">
        <el-table-column prop="name" label="名称" width="150"/>
        <el-table-column prop="prompt" label="提示词" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="prompt-cell">{{ row.prompt }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center">
          <template #default="{ row, $index }">
            <el-button type="primary" link @click="handleEdit(row, $index)">
              编辑
            </el-button>
            <el-button type="danger" link @click="handleDelete($index)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="quickInputList.length === 0" description="暂无快捷输入"/>
    </div>

    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
    </template>

    <!-- 编辑弹框 -->
    <QuickInputEditDialog
        v-model:visible="editDialogVisible"
        :item="currentEditItem"
        :is-edit="isEditMode"
        @confirm="handleEditConfirm"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import {ref} from 'vue'
import {Plus} from '@element-plus/icons-vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import type {QuickInputItem} from '@/stores/modules/quickInput'
import {useQuickInputStore} from '@/stores/modules/quickInput'
import QuickInputEditDialog from './QuickInputEditDialog.vue'

const quickInputStore = useQuickInputStore()

const dialogVisible = defineModel<boolean>('visible', {default: false})
const editDialogVisible = ref(false)
const currentEditItem = ref<QuickInputItem | undefined>(undefined)
const currentEditIndex = ref<number>(-1)
const isEditMode = ref(false)

// 直接使用 store 中的数据
const quickInputList = quickInputStore.quickInputList

// 新建快捷输入
const handleAdd = () => {
  isEditMode.value = false
  currentEditItem.value = undefined
  editDialogVisible.value = true
}

// 编辑快捷输入
const handleEdit = (item: QuickInputItem, index: number) => {
  isEditMode.value = true
  currentEditItem.value = {...item}
  currentEditIndex.value = index
  editDialogVisible.value = true
}

// 删除快捷输入
const handleDelete = (index: number) => {
  ElMessageBox.confirm('确定要删除这个快捷输入吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    quickInputList.splice(index, 1)
    ElMessage.success('删除成功')
  }).catch(() => {
    // 取消删除
  })
}

// 编辑确认
const handleEditConfirm = (item: QuickInputItem) => {
  if (isEditMode.value && currentEditIndex.value !== -1) {
    // 编辑模式
    quickInputList[currentEditIndex.value] = item
    ElMessage.success('编辑成功')
  } else {
    // 新建模式
    quickInputList.push(item)
    ElMessage.success('新建成功')
  }
}

const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped>
.management-container {
  min-height: 400px;
}

.toolbar {
  display: flex;
  justify-content: flex-start;
}

.prompt-cell {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
