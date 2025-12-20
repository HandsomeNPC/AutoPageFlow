<template>
  <div class="agent-message-bubble">
    <div class="avatar">
      <el-icon :size="24">
        <Connection/>
      </el-icon>
    </div>
    <div class="bubble-content">
      <div class="message-text">{{ message }}</div>
      <div class="message-time">{{ formattedTime }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue'
import {Connection} from '@element-plus/icons-vue'

interface Props {
  message: string
  timestamp?: number
}

const props = withDefaults(defineProps<Props>(), {
  timestamp: () => Date.now()
})

const formattedTime = computed(() => {
  const date = new Date(props.timestamp)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
})
</script>

<style scoped>
.agent-message-bubble {
  display: flex;
  justify-content: flex-start;
  gap: 12px;
  margin-bottom: 16px;
  padding: 0 16px;
}

.bubble-content {
  max-width: 70%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.message-text {
  background: white;
  color: var(--el-text-color-primary);
  padding: 12px 16px;
  border-radius: 16px 16px 16px 4px;
  word-break: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid var(--el-border-color-light);
}

.message-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  padding: 0 4px;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
}
</style>
