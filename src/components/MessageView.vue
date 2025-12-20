<template>
  <div class="message-view" ref="messageViewRef">
    <div v-if="messages.length === 0" class="empty-state">
      <el-empty description="暂无消息，开始对话吧！">
        <template #image>
          <el-icon :size="100" color="#909399">
            <ChatDotRound/>
          </el-icon>
        </template>
      </el-empty>
    </div>

    <div v-else class="messages-container">
      <template v-for="(message, index) in messages" :key="message.timestamp">
        <UserMessageBubble
            v-if="message.role === 'user'"
            :message="message.content"
            :timestamp="message.timestamp"
        />
        <AgentMessageBubble
            v-else-if="message.role === 'assistant'"
            :message="message.content"
            :timestamp="message.timestamp"
        />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import {nextTick, ref} from 'vue'
import {ChatDotRound} from '@element-plus/icons-vue'
import UserMessageBubble from '@/components/chat/UserMessageBubble.vue'
import AgentMessageBubble from '@/components/chat/AgentMessageBubble.vue'

export interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

const messages = ref<Message[]>([])
const messageViewRef = ref<HTMLElement>()

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messageViewRef.value) {
      messageViewRef.value.scrollTop = messageViewRef.value.scrollHeight
    }
  })
}

// 添加消息
const addMessage = (role: 'user' | 'assistant', content: string): Message => {
  const message: Message = {
    role,
    content,
    timestamp: Date.now()
  }
  messages.value.push(message)
  scrollToBottom()
  return message
}

// 更新最后一条消息内容
const updateLastMessage = (content: string) => {
  if (messages.value.length > 0) {
    const lastMessage = messages.value[messages.value.length - 1]
    lastMessage.content = content
  }
}

// 清空消息
const clearMessages = () => {
  messages.value = []
}

// 暴露方法给父组件
defineExpose({
  addMessage,
  updateLastMessage,
  clearMessages
})
</script>

<style scoped>
.message-view {
  flex: 1;
  overflow-y: auto;
  background: var(--el-fill-color-light);
  padding: 16px 0;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.messages-container {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

/* 滚动条样式 */
.message-view::-webkit-scrollbar {
  width: 8px;
}

.message-view::-webkit-scrollbar-track {
  background: var(--el-fill-color-lighter);
}

.message-view::-webkit-scrollbar-thumb {
  background: var(--el-border-color);
  border-radius: 4px;
}

.message-view::-webkit-scrollbar-thumb:hover {
  background: var(--el-border-color-dark);
}
</style>
