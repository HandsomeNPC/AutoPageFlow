<script setup lang="ts">
import {ref} from 'vue'
import ChatInterface from './components/ChatInterface.vue'
import {ChatBrowserAgent} from './agent/chat-agent'
import type {ModelConfig} from './agent/types'

// 状态管理
const apiKey = ref('')
const baseUrl = ref('https://api.openai.com/v1')
const modelName = ref('gpt-4')
const isConfigured = ref(false)
const showConfig = ref(true)
let currentAgent: ChatBrowserAgent | null = null
let currentAssistantMessage: any = null

// ChatInterface 组件引用
const chatInterfaceRef = ref<InstanceType<typeof ChatInterface>>()

// 检查配置
function checkConfiguration() {
  isConfigured.value = !!(apiKey.value.trim() && baseUrl.value.trim() && modelName.value.trim())
  if (isConfigured.value) {
    showConfig.value = false
    // 保存配置到本地存储
    saveConfiguration()
  }
}

// 保存配置到本地存储
function saveConfiguration() {
  localStorage.setItem('autopageflow-config', JSON.stringify({
    apiKey: apiKey.value,
    baseUrl: baseUrl.value,
    modelName: modelName.value
  }))
}

// 从本地存储加载配置
function loadConfiguration() {
  try {
    const config = localStorage.getItem('autopageflow-config')
    if (config) {
      const parsed = JSON.parse(config)
      apiKey.value = parsed.apiKey || ''
      baseUrl.value = parsed.baseUrl || 'https://api.openai.com/v1'
      modelName.value = parsed.modelName || 'gpt-4'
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

  const modelConfig: Partial<ModelConfig> = {
    baseUrl: baseUrl.value,
    apiKey: apiKey.value,
    modelName: modelName.value
  }

  currentAgent = new ChatBrowserAgent(modelConfig, {}, {
    onThinking: (thinking: string) => {
      if (currentAssistantMessage && chatInterfaceRef.value) {
        // 更新思考过程到当前助手消息
        chatInterfaceRef.value.addThinking(currentAssistantMessage.id, thinking)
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
  try {
    const agent = createAgent()
    currentAssistantMessage = {
      id: Date.now().toString() // 临时ID，实际应该由ChatInterface生成
    }

    // 异步执行任务
    agent.runTask(message).catch((error) => {
      console.error('Task execution failed:', error)
      currentAssistantMessage = null
    })

  } catch (error) {
    console.error('Failed to handle message:', error)
    currentAssistantMessage = null
  }
}

// 重置配置
function resetConfiguration() {
  localStorage.removeItem('autopageflow-config')
  apiKey.value = ''
  baseUrl.value = 'https://api.openai.com/v1'
  modelName.value = 'gpt-4'
  showConfig.value = true
  isConfigured.value = false
}

// 页面加载时检查配置
loadConfiguration()
</script>

<template>
  <div class="app-container">
    <!-- 配置界面 -->
    <div v-if="showConfig" class="config-overlay">
      <div class="config-modal">
        <div class="config-header">
          <h2>🤖 AutoPageFlow 网页助手</h2>
          <p>请先配置您的AI模型设置</p>
        </div>

        <div class="config-form">
          <div class="form-group">
            <label>API Base URL</label>
            <input
                v-model="baseUrl"
                type="text"
                placeholder="https://api.openai.com/v1"
                @input="checkConfiguration"
            />
            <div class="help-text">
              OpenAI API地址或兼容的API地址
            </div>
          </div>

          <div class="form-group">
            <label>API Key</label>
            <input
                v-model="apiKey"
                type="password"
                placeholder="sk-..."
                @input="checkConfiguration"
            />
            <div class="help-text">
              您的API密钥，将安全保存在本地
            </div>
          </div>

          <div class="form-group">
            <label>模型名称</label>
            <input
                v-model="modelName"
                type="text"
                placeholder="gpt-4"
                @input="checkConfiguration"
            />
            <div class="help-text">
              支持的模型：gpt-4, gpt-3.5-turbo, claude-3-sonnet 等
            </div>
          </div>

          <div class="config-actions">
            <button
                @click="checkConfiguration"
                :disabled="!isConfigured"
                class="btn-primary"
            >
              开始使用
            </button>
          </div>
        </div>

        <div class="config-footer">
          <div class="feature-list">
            <div class="feature-item">
              <span class="feature-icon">💬</span>
              <span>自然语言对话</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">🎯</span>
              <span>智能意图识别</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">🔧</span>
              <span>自动化网页操作</span>
            </div>
            <div class="feature-item">
              <span class="feature-icon">📸</span>
              <span>实时页面分析</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 主界面 -->
    <div v-else class="main-container">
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
          <button @click="showConfig = true" class="btn-config">
            ⚙️ 配置
          </button>
          <button @click="resetConfiguration" class="btn-reset">
            🔄 重置
          </button>
        </div>
      </div>

      <!-- 对话界面 -->
      <div class="chat-container">
        <ChatInterface ref="chatInterfaceRef" @send-message="handleSendMessage"/>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* 配置界面样式 */
.config-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.config-modal {
  background: white;
  border-radius: 16px;
  padding: 32px;
  max-width: 480px;
  width: 90%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
}

.config-header {
  text-align: center;
  margin-bottom: 32px;
}

.config-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #333;
}

.config-header p {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.config-form {
  margin-bottom: 32px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e1e5e9;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #667eea;
}

.form-group input::placeholder {
  color: #9ca3af;
}

.help-text {
  margin-top: 4px;
  font-size: 12px;
  color: #6b7280;
  line-height: 1.4;
}

.config-actions {
  text-align: center;
}

.btn-primary {
  background: #667eea;
  color: white;
  border: none;
  padding: 12px 32px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary:hover:not(:disabled) {
  background: #5a67d8;
}

.btn-primary:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.config-footer {
  border-top: 1px solid #e5e7eb;
  padding-top: 24px;
}

.feature-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #6b7280;
}

.feature-icon {
  font-size: 16px;
}

/* 主界面样式 */
.main-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: white;
  border-bottom: 1px solid #e5e7eb;
  padding: 12px 16px;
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

.btn-config,
.btn-reset {
  background: #f3f4f6;
  border: none;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-config:hover,
.btn-reset:hover {
  background: #e5e7eb;
}

.chat-container {
  flex: 1;
  overflow: hidden;
}
</style>
