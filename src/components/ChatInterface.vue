<template>
  <div class="chat-interface">
    <!-- 对话消息区域 -->
    <div class="messages-container" ref="messagesContainer">
      <div
          v-for="message in messages"
          :key="message.id"
          :class="['message', message.role]"
      >
        <div class="message-content">
          <!-- 用户消息 -->
          <div v-if="message.role === 'user'" class="user-message">
            <div class="avatar">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12Z"
                      fill="#667EEA"/>
                <path d="M12 14C7.59 14 4 15.79 4 18V20H20V18C20 15.79 16.41 14 12 14Z" fill="#667EEA"/>
              </svg>
            </div>
            <div class="text">{{ message.content }}</div>
          </div>

          <!-- AI助手消息 -->
          <div v-else-if="message.role === 'assistant'" class="assistant-message">
            <div class="avatar">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" fill="#10B981"/>
                <path d="M8 12L11 15L16 9" stroke="white" stroke-width="2" stroke-linecap="round"
                      stroke-linejoin="round"/>
              </svg>
            </div>
            <div class="content-wrapper">
              <!-- 思考过程 - 只在思考中显示 -->
              <div v-if="message.isThinking && message.thinking" class="thinking">
                <div class="thinking-label">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M12 3L2 12H8V21L16 12H10V3Z" fill="#9CA3AF"/>
                  </svg>
                  💭 思考过程
                </div>
                <div class="thinking-content">
                  {{ message.thinking }}
                </div>
              </div>

              <!-- 回答内容 - 只在非思考状态或无思考内容时显示 -->
              <div v-if="!message.isThinking" class="text">{{ message.content }}</div>
            </div>
          </div>

          <!-- 系统消息 -->
          <div v-else-if="message.role === 'system'" class="system-message">
            <div class="system-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path
                    d="M13 16H12V12H11M12 8H12V8M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                    stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="text">{{ message.content }}</div>
          </div>
        </div>

        <div class="timestamp">
          {{ formatTime(message.timestamp) }}
        </div>
      </div>

      <!-- 正在输入指示器 -->
      <div v-if="isTyping" class="message assistant typing">
        <div class="avatar">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" fill="#10B981"/>
          </svg>
        </div>
        <div class="typing-indicator">
          <div class="dot"></div>
          <div class="dot"></div>
          <div class="dot"></div>
        </div>
      </div>
    </div>

    <!-- 快捷语句 -->
    <div v-if="quickInputs.length > 0" class="quick-inputs-section">
      <div class="quick-inputs-header">
        <span class="quick-inputs-label">快捷语句</span>
        <button @click="loadQuickInputs" class="refresh-btn" title="刷新快捷语句">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path
                d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6c0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6c0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4l-4-4v3z"
                fill="#6b7280"/>
          </svg>
        </button>
      </div>
      <div class="quick-inputs-buttons">
        <button
            v-for="item in quickInputs"
            :key="item.id"
            @click="useQuickInput(item)"
            class="quick-input-btn"
            :title="item.content"
        >
          {{ item.name }}
        </button>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="input-container">
      <div class="input-wrapper">
        <textarea
            v-model="inputMessage"
            @keydown="handleKeyDown"
            @input="adjustTextareaHeight"
            placeholder="请输入您的指令，例如：帮我搜索今天的新闻..."
            class="message-input"
            ref="textareaRef"
            rows="1"
        ></textarea>
        <button
            @click="sendMessage"
            :disabled="!inputMessage.trim() || isProcessing"
            class="send-button"
        >
          <svg v-if="!isProcessing" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M2 21L21 12L2 3V10L17 12L2 14V21Z" fill="white"/>
          </svg>
          <div v-else class="loading-spinner">
            <div class="spinner"></div>
          </div>
        </button>
      </div>

      <!-- 快捷操作 -->
      <div class="quick-actions">
        <button
            v-for="action in quickActions"
            :key="action.label"
            @click="quickAction(action.prompt)"
            class="quick-action-btn"
        >
          {{ action.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {nextTick, onMounted, ref} from 'vue'

// 类型定义
interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  thinking?: string
  isThinking?: boolean
  timestamp: number
}

interface QuickAction {
  label: string
  prompt: string
}

interface QuickInput {
  id: string
  name: string
  content: string
}

// Props
interface Props {
  onSendMessage?: (message: string) => Promise<void>
}

const props = defineProps<Props>()

// 响应式数据
const messages = ref<Message[]>([])
const inputMessage = ref('')
const isTyping = ref(false)
const isProcessing = ref(false)
const quickInputs = ref<QuickInput[]>([])
const showQuickInputsDialog = ref(false)

// DOM 引用
const messagesContainer = ref<HTMLElement>()
const textareaRef = ref<HTMLTextAreaElement>()

// 快捷操作
const quickActions: QuickAction[] = []

// 生成唯一ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

// 格式化时间
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}


// 添加消息
const addMessage = (message: Omit<Message, 'id' | 'timestamp'>) => {
  const newMessage: Message = {
    ...message,
    id: generateId(),
    timestamp: Date.now()
  }
  messages.value.push(newMessage)
  scrollToBottom()
  return newMessage
}

// 滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

// 调整文本框高度
const adjustTextareaHeight = () => {
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto'
    textareaRef.value.style.height = textareaRef.value.scrollHeight + 'px'
  }
}

// 发送消息
const sendMessage = async () => {
  if (!inputMessage.value.trim() || isProcessing.value) return

  const message = inputMessage.value.trim()
  inputMessage.value = ''

  // 调整文本框高度
  adjustTextareaHeight()

  // 添加用户消息
  addMessage({
    role: 'user',
    content: message
  })

  // 设置处理状态
  isProcessing.value = true
  isTyping.value = true

  try {
    // 调用父组件的处理函数
    if (props.onSendMessage) {
      await props.onSendMessage(message)
    }
  } catch (error) {
    console.error('发送消息失败:', error)
    addMessage({
      role: 'system',
      content: '发送消息失败，请重试'
    })
  } finally {
    isProcessing.value = false
    isTyping.value = false
  }
}

// 使用快捷输入
const useQuickInput = (item: QuickInput) => {
  inputMessage.value = item.content
  // 聚焦到输入框
  nextTick(() => {
    if (textareaRef.value) {
      textareaRef.value.focus()
    }
  })
}

// 显示快捷输入设置对话框
const showQuickInputsSettings = () => {
  showQuickInputsDialog.value = true
}

// 加载快捷输入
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

// 监听存储变化
const watchStorageChanges = () => {
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'autopageflow-quick-inputs') {
      loadQuickInputs()
    }
  }
  window.addEventListener('storage', handleStorageChange)

  // 返回清理函数
  return () => {
    window.removeEventListener('storage', handleStorageChange)
  }
}

// 快捷操作
const quickAction = (prompt: string) => {
  inputMessage.value = prompt
  sendMessage()
}

// 键盘事件处理
const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendMessage()
  }
}

// 获取消息（外部调用）
const getMessage = (messageId: string) => {
  return messages.value.find(m => m.id === messageId)
}

// 添加思考过程（外部调用）
const addThinking = (messageId: string, thinking: string) => {
  const message = messages.value.find(m => m.id === messageId)
  if (message) {
    message.thinking = thinking
    message.isThinking = true
  }
}

// 完成思考并显示最终消息
const finishThinking = (messageId: string, content: string) => {
  const message = messages.value.find(m => m.id === messageId)
  if (message) {
    message.isThinking = false
    message.content = content
    message.thinking = undefined
  }
}

// 添加助手回复
const addAssistantResponse = (content: string, thinking?: string) => {
  return addMessage({
    role: 'assistant',
    content,
    thinking,
    isThinking: !!thinking
  })
}

// 清空对话
const clearMessages = () => {
  messages.value = []
}

// 组件挂载时的初始化
onMounted(() => {
  // 加载快捷输入
  loadQuickInputs()

  // 监听存储变化（跨标签页同步）
  watchStorageChanges()

  // 添加欢迎消息
  addMessage({
    role: 'assistant',
    content: '👋 您好！我是您的网页助手，可以帮您执行各种网页操作。请告诉我您需要做什么？'
  })
})

// 暴露方法给父组件
defineExpose({
  addMessage,
  addAssistantResponse,
  addThinking,
  finishThinking,
  getMessage,
  clearMessages,
  showQuickInputsSettings
})
</script>

<style scoped>
.chat-interface {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: #f9fafb;
  overflow: hidden;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  scroll-behavior: smooth;
  min-height: 0;
}

.message {
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.message.user {
  align-items: flex-end;
}

.message.assistant {
  align-items: flex-start;
}

.message.system {
  align-items: center;
}

.message-content {
  max-width: 85%;
  display: flex;
  gap: 6px;
}

.user-message {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  background: #667eea;
  color: white;
  padding: 8px 12px;
  border-radius: 12px 12px 4px 12px;
}

.assistant-message {
  display: flex;
  gap: 6px;
  align-items: flex-start;
}

.system-message {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #f3f4f6;
  color: #6b7280;
  padding: 6px 10px;
  border-radius: 10px;
  font-size: 12px;
}

.avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-message .avatar {
  background: white;
  color: #667eea;
}

.assistant-message .avatar {
  background: #10b981;
  color: white;
}

.text {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.4;
  font-size: 13px;
}

.content-wrapper {
  background: white;
  border-radius: 12px;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  max-width: 100%;
}

.thinking {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border: 1px solid #0ea5e9;
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 6px;
  box-shadow: 0 1px 2px rgba(14, 165, 233, 0.1);
}

.thinking-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #0c4a6e;
  margin-bottom: 4px;
  font-weight: 600;
}

.thinking-content {
  font-size: 12px;
  color: #075985;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-word;
}


.timestamp {
  font-size: 11px;
  color: #9ca3af;
  margin: 0 8px;
}

.typing-indicator {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 8px 12px;
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #9ca3af;
  animation: typing 1.4s infinite;
}

.dot:nth-child(2) {
  animation-delay: 0.2s;
}

.dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

.input-container {
  border-top: 1px solid #e5e7eb;
  background: white;
  padding: 12px;
  flex-shrink: 0;
}

.input-wrapper {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}

.message-input {
  flex: 1;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.4;
  resize: none;
  outline: none;
  transition: border-color 0.2s;
  min-height: 36px;
  max-height: 80px;
}

.message-input:focus {
  border-color: #667eea;
}

.message-input::placeholder {
  color: #9ca3af;
}

.send-button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #667eea;
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
  flex-shrink: 0;
}

.send-button:hover:not(:disabled) {
  background: #5a67d8;
}

.send-button:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #f3f4f6;
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.quick-actions {
  display: flex;
  gap: 6px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.quick-action-btn {
  padding: 4px 8px;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  background: white;
  color: #6b7280;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-action-btn:hover {
  background: #f9fafb;
  border-color: #667eea;
  color: #667eea;
}

/* 滚动条样式 */
.messages-container::-webkit-scrollbar {
  width: 6px;
}

.messages-container::-webkit-scrollbar-track {
  background: transparent;
}

.messages-container::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 3px;
}

.messages-container::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* 快捷输入样式 */
.quick-inputs-section {
  border-top: 1px solid #e5e7eb;
  background: white;
  padding: 8px 12px;
  flex-shrink: 0;
}

.quick-inputs-header {
  margin-bottom: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.quick-inputs-label {
  font-size: 11px;
  font-weight: 500;
  color: #6b7280;
}

.refresh-btn {
  padding: 4px;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.refresh-btn:hover {
  background: #f3f4f6;
}

.refresh-btn:active {
  transform: rotate(180deg);
  transition: transform 0.3s ease;
}

.quick-inputs-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.quick-input-btn {
  padding: 3px 8px;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  background: #f9fafb;
  color: #374151;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-input-btn:hover {
  background: #667eea;
  color: white;
  border-color: #667eea;
}
</style>
