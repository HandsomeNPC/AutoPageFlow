<template>
  <div class="user-message-bubble">
    <div class="bubble-content">
      <div class="message-text">{{ message }}</div>
      <div class="message-time">{{ formattedTime }}</div>
    </div>
    <div class="avatar">
      <el-icon :size="24">
        <User/>
      </el-icon>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue'
import {User} from '@element-plus/icons-vue'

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
.user-message-bubble {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 16px;
  padding: 0 16px;
}

.bubble-content {
  max-width: 70%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.message-text {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 12px 16px;
  border-radius: 16px 16px 4px 16px;
  word-break: break-word;
  white-space: pre-wrap;
  line-height: 1.5;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}
</style>
