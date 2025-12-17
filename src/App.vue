<script setup lang="ts">
import {onMounted, ref} from 'vue'
import {ElMessage} from 'element-plus'
import ChatInterface from './components/ChatInterface.vue'
import ConfigDialog from './components/ConfigDialog.vue'
import {ChatBrowserAgent} from './agent/chat-agent'
import type {ModelConfig} from './agent/types'

// 状态管理
const modelConfig = ref<ModelConfig>({
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  modelName: 'gpt-4'
})
const isConfigured = ref(false)
const showConfigDialog = ref(false)
let currentAgent: ChatBrowserAgent | null = null
let currentAssistantMessage: any = null

// ChatInterface 组件引用
const chatInterfaceRef = ref<InstanceType<typeof ChatInterface>>()

// 检查配置
function checkConfiguration() {
  isConfigured.value = !!(
      modelConfig.value.apiKey?.trim() &&
      modelConfig.value.baseUrl?.trim() &&
      modelConfig.value.modelName?.trim()
  )
}

// 保存配置
function handleSaveConfig(config: ModelConfig) {
  modelConfig.value = config
  checkConfiguration()

  // 重新创建agent实例
  if (isConfigured.value) {
    createAgent()
    ElMessage.success('配置已保存，可以开始使用了！')
  }
}

// 取消配置
function handleCancelConfig() {
  if (!isConfigured.value) {
    ElMessage.warning('请先完成配置才能使用助手')
  }
}

// 从本地存储加载配置
function loadConfiguration() {
  try {
    const config = localStorage.getItem('autopageflow-config')
    if (config) {
      const parsed = JSON.parse(config)
      modelConfig.value = {
        baseUrl: parsed.baseUrl || 'https://api.openai.com/v1',
        apiKey: parsed.apiKey || '',
        modelName: parsed.modelName || 'gpt-4'
      }
      checkConfiguration()
    }
  } catch (error) {
    console.warn('Failed to load configuration:', error)
  }
}

// 创建Agent实例
function createAgent(): ChatBrowserAgent {
  if (currentAgent) {
    currentAgent.stop()
  }

  currentAgent = new ChatBrowserAgent(modelConfig.value, {}, {
    onThinking: (thinking: string) => {
      if (currentAssistantMessage && chatInterfaceRef.value) {
        // 更新思考过程到当前助手消息
        chatInterfaceRef.value.addThinking(currentAssistantMessage.id, thinking)
        // 同时更新消息内容为思考过程，确保用户能看到实时思考
        const message = chatInterfaceRef.value.getMessage(currentAssistantMessage.id)
        if (message) {
          message.content = '💭 思考中...'
        }
      }
    },
    onAction: (action: Record<string, any>) => {
      if (currentAssistantMessage && chatInterfaceRef.value) {
        // 更新操作状态到当前助手消息
        chatInterfaceRef.value.updateMessageStatus(currentAssistantMessage.id, 'pending', action)
      }
    },
    onStepComplete: (result) => {
      if (currentAssistantMessage && chatInterfaceRef.value) {
        chatInterfaceRef.value.updateMessageStatus(
            currentAssistantMessage.id,
            result.success ? 'success' : 'error',
            result.action
        )
      }
    },
    onTaskComplete: (message: string) => {
      if (chatInterfaceRef.value) {
        chatInterfaceRef.value.addAssistantResponse(
            `✅ 任务完成：${message}`,
            '',
            {finish: true}
        )
      }
      currentAssistantMessage = null
    },
    onError: (error: Error) => {
      if (chatInterfaceRef.value) {
        chatInterfaceRef.value.addAssistantResponse(
            `❌ 执行出错：${error.message}`,
            '',
            {error: true}
        )
      }
      currentAssistantMessage = null
    },
    onScreenshot: (screenshot: string) => {
      console.log('Screenshot captured:', screenshot.length)
      // 这里可以处理截图，比如显示在对话中
    }
  })

  return currentAgent
}

// 处理发送消息
async function handleSendMessage(message: string) {
  // 检查配置
  if (!isConfigured.value) {
    ElMessage.warning('请先配置AI模型设置')
    showConfigDialog.value = true
    return
  }

  try {
    // 创建初始的助手消息用于显示思考过程和执行状态
    if (chatInterfaceRef.value) {
      currentAssistantMessage = chatInterfaceRef.value.addAssistantResponse(
          '🤔 正在思考如何执行您的指令...',
          '', // 初始思考过程为空，会通过回调更新
          {initial: true}
      )
    }

    const agent = createAgent()

    // 异步执行任务
    agent.runTask(message).catch((error) => {
      console.error('Task execution failed:', error)
      if (chatInterfaceRef.value && currentAssistantMessage) {
        chatInterfaceRef.value.updateMessageStatus(
            currentAssistantMessage.id,
            'error',
            {error: true}
        )
        chatInterfaceRef.value.addAssistantResponse(
            `❌ 任务执行失败：${error.message}`,
            '',
            {error: true}
        )
      }
      ElMessage.error('任务执行失败：' + error.message)
      currentAssistantMessage = null
    })

  } catch (error) {
    console.error('Failed to handle message:', error)
    if (chatInterfaceRef.value) {
      chatInterfaceRef.value.addAssistantResponse(
          `❌ 发送消息失败：${error}`,
          '',
          {error: true}
      )
    }
    ElMessage.error('发送消息失败：' + error)
    currentAssistantMessage = null
  }
}

// 重新配置
function handleReconfigure() {
  showConfigDialog.value = true
}

// 页面加载时检查配置
onMounted(() => {
  loadConfiguration()

  // 如果没有配置，显示配置对话框
  if (!isConfigured.value) {
    setTimeout(() => {
      showConfigDialog.value = true
    }, 500)
  }
})
</script>

<template>
  <div class="app-container">
    <!-- 主界面 -->
    <div class="main-container">
      <!-- 顶部栏 -->
      <div class="header">
        <div class="header-left">
          <h1>🤖 AutoPageFlow</h1>
          <div class="status-indicator" :class="{ active: currentAgent?.isActive() }">
            <div class="status-dot"></div>
            <span>{{ currentAgent?.isActive() ? '运行中' : '就绪' }}</span>
          </div>
        </div>
        <div class="header-right">
          <el-button @click="handleReconfigure" type="primary" :icon="Setting">
            配置
          </el-button>
        </div>
      </div>

      <!-- 对话界面 -->
      <div class="chat-container">
        <ChatInterface ref="chatInterfaceRef" @send-message="handleSendMessage"/>
      </div>
    </div>

    <!-- 配置弹框 -->
    <ConfigDialog
        v-model="showConfigDialog"
        :model-config="modelConfig"
        @save="handleSaveConfig"
        @cancel="handleCancelConfig"
    />
  </div>
</template>

<style scoped>
.app-container {
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.main-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: white;
  border-bottom: 1px solid #e5e7eb;
  padding: 12px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-left h1 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #6b7280;
  padding: 4px 8px;
  border-radius: 12px;
  background: #f3f4f6;
}

.status-indicator.active {
  background: #dcfce7;
  color: #16a34a;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #9ca3af;
}

.status-indicator.active .status-dot {
  background: #16a34a;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.header-right {
  display: flex;
  gap: 8px;
}

.chat-container {
  flex: 1;
  overflow: hidden;
}
</style>
