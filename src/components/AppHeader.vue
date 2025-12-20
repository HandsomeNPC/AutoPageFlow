<template>
  <div class="app-header">
    <div class="header-left">
      <h1 class="app-title">AutoPageFlow</h1>
    </div>

    <div class="header-right">
      <!-- 创建新对话按钮 -->
      <el-button
          type="primary"
          circle
          @click="handleNewChat"
          title="创建新对话"
      >
        <el-icon>
          <Plus/>
        </el-icon>
      </el-button>

      <!-- 快捷输入管理按钮 -->
      <el-button
          circle
          @click="showQuickInputManagement = true"
          title="快捷输入管理"
      >
        <el-icon>
          <Memo/>
        </el-icon>
      </el-button>

      <!-- 智能体管理按钮 -->
      <el-button
          circle
          @click="showClientManagement = true"
          title="智能体管理"
      >
        <el-icon>
          <Setting/>
        </el-icon>
      </el-button>
    </div>

    <!-- 快捷输入管理弹框 -->
    <QuickInputManagementDialog v-model:visible="showQuickInputManagement"/>

    <!-- 智能体管理弹框 -->
    <ClientManagementDialog
        v-model:visible="showClientManagement"
        @update-client="handleUpdateClient"
    />
  </div>
</template>

<script setup lang="ts">
import {ref} from 'vue'
import {Memo, Plus, Setting} from '@element-plus/icons-vue'
import QuickInputManagementDialog from '@/components/quickInput/QuickInputManagementDialog.vue'
import ClientManagementDialog from '@/components/clientConfig/ClientManagementDialog.vue'
import type {ClientType} from '@/agent/client/clientConfig'

const emit = defineEmits<{
  newChat: []
  updateClient: [clientType: ClientType]
}>()

const showQuickInputManagement = ref(false)
const showClientManagement = ref(false)

// 创建新对话
const handleNewChat = () => {
  emit('newChat')
}

// 更新智能体
const handleUpdateClient = (clientType: ClientType) => {
  emit('updateClient', clientType)
}
</script>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header-left {
  display: flex;
  align-items: center;
}

.app-title {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: white;
  letter-spacing: 0.5px;
}

.header-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.header-right :deep(.el-button) {
  background-color: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  color: white;
  transition: all 0.3s ease;
}

.header-right :deep(.el-button:hover) {
  background-color: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.4);
  transform: translateY(-2px);
}

.header-right :deep(.el-button.is-circle) {
  width: 40px;
  height: 40px;
}

.header-right :deep(.el-button--primary) {
  background-color: rgba(255, 255, 255, 0.9);
  border-color: rgba(255, 255, 255, 1);
  color: #667eea;
}

.header-right :deep(.el-button--primary:hover) {
  background-color: white;
  border-color: white;
}
</style>
