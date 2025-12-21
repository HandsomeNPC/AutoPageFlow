<template>
  <el-dialog
      v-model="dialogVisible"
      title="Client 管理"
      width="90%"
      @close="handleClose"
  >
    <div class="client-list">
      <div
          v-for="clientType in clientTypes"
          :key="clientType.value"
          class="client-item"
          :class="{ 'active': isSelected(clientType.value) }"
          @click="handleSelect(clientType.value)"
      >
        <div class="client-info">
          <div class="client-name">
            <el-icon v-if="isSelected(clientType.value)" class="check-icon">
              <Check/>
            </el-icon>
            {{ clientType.label }}
          </div>
          <div class="client-desc">{{ clientType.description }}</div>
        </div>
        <div class="client-actions">
          <el-button
              v-if="clientType.configurable"
              type="primary"
              link
              @click.stop="handleConfig(clientType.value)"
          >
            配置
          </el-button>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
    </template>

    <!-- Model Client 配置弹框 -->
    <ModelClientConfigDialog
        v-model:visible="modelConfigDialogVisible"
    />

    <!-- MaxKB Client 配置弹框 -->
    <MaxkbClientConfigDialog
        v-model:visible="maxkbConfigDialogVisible"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue'
import {Check} from '@element-plus/icons-vue'
import {ElMessage} from 'element-plus'
import {useClientStore} from '@/stores/modules/client'
import {ClientType} from '@/agent/client/clientConfig'
import ModelClientConfigDialog from './ModelClientConfigDialog.vue'
import MaxkbClientConfigDialog from './MaxkbClientConfigDialog.vue'

const clientStore = useClientStore()

const dialogVisible = defineModel<boolean>('visible', {default: false})

const emit = defineEmits<{
  updateClient: [clientType: ClientType]
}>()

const modelConfigDialogVisible = ref(false)
const maxkbConfigDialogVisible = ref(false)

// Client 类型列表
const clientTypes = [
  {
    value: ClientType.MODEL,
    label: 'Model Client',
    description: '直接调用 OpenAI 兼容的 API',
    configurable: true
  },
  {
    value: ClientType.MAXKB,
    label: 'MaxKB Client',
    description: '使用 MaxKB 平台进行对话',
    configurable: true
  }
]

// 当前选中的 Client 类型
const selectedClientType = computed(() => clientStore.getSelectedClientType())

// 判断是否选中
const isSelected = (type: ClientType) => {
  return selectedClientType.value === type
}

// 选择 Client
const handleSelect = (type: ClientType) => {
  clientStore.setSelectedClientType(type)
  emit('updateClient', type)
  ElMessage.success(`已切换到 ${clientTypes.find(c => c.value === type)?.label}`)
}

// 打开配置
const handleConfig = (type: ClientType) => {
  if (type === ClientType.MODEL) {
    modelConfigDialogVisible.value = true
  } else if (type === ClientType.MAXKB) {
    maxkbConfigDialogVisible.value = true
  }
}

const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped>
.client-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.client-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.client-item:hover {
  border-color: var(--el-color-primary);
  background-color: var(--el-fill-color-light);
}

.client-item.active {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

.client-info {
  flex: 1;
}

.client-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 4px;
}

.check-icon {
  color: var(--el-color-primary);
}

.client-desc {
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.client-actions {
  display: flex;
  gap: 8px;
}
</style>
