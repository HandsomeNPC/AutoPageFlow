<template>
  <div class="app-footer">
    <!-- 快捷输入选择器 -->
    <QuickInputSelector @select="handleQuickInputSelect"/>

    <!-- 输入区域 -->
    <div class="input-container">
      <div class="input-wrapper">
        <el-input
            v-model="inputMessage"
            type="textarea"
            :rows="3"
            :autosize="{ minRows: 1, maxRows: 5 }"
            placeholder="请输入您的指令..."
            @keydown.enter.exact.prevent="handleSend"
            :disabled="isProcessing"
        />
        <el-button
            type="primary"
            :disabled="!inputMessage.trim() && !isProcessing"
            @click="handleButtonClick"
            class="send-button"
        >
          <el-icon v-if="!isProcessing">
            <Promotion/>
          </el-icon>
          <el-icon v-else>
            <Close/>
          </el-icon>
          {{ isProcessing ? '停止' : '发送' }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {ref} from 'vue'
import {Close, Promotion} from '@element-plus/icons-vue'
import QuickInputSelector from '@/components/quickInput/QuickInputSelector.vue'
import type {QuickInputItem} from '@/stores/modules/quickInput'

interface Props {
  isProcessing?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isProcessing: false
})

const emit = defineEmits<{
  send: [message: string]
  stop: []
}>()

const inputMessage = ref('')

// 处理快捷输入选择
const handleQuickInputSelect = (item: QuickInputItem) => {
  inputMessage.value = item.prompt
}

// 处理发送
const handleSend = () => {
  if (!inputMessage.value.trim() || props.isProcessing) return

  const message = inputMessage.value.trim()
  emit('send', message)
  inputMessage.value = ''
}

// 处理按钮点击（发送/停止）
const handleButtonClick = () => {
  if (props.isProcessing) {
    emit('stop')
  } else {
    handleSend()
  }
}
</script>

<style scoped>
.app-footer {
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: white;
  border-top: 1px solid var(--el-border-color);
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.05);
}

.input-container {
  margin-top: 12px;
}

.input-wrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.input-wrapper :deep(.el-textarea) {
  flex: 1;
}

.input-wrapper :deep(.el-textarea__inner) {
  resize: none;
  border-radius: 8px;
  padding: 12px;
  font-size: 14px;
}

.send-button {
  height: 40px;
  padding: 0 24px;
  border-radius: 8px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.send-button :deep(.el-icon) {
  font-size: 16px;
}
</style>
