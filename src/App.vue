<template>
  <div class="app-container">
    <!-- 主界面 -->
    <div class="main-container">
      <!-- 顶部栏 -->
      <div class="header">
        <div class="header-left">
          <span class="title">🤖 AutoPageFlow</span>
        </div>
        <div class="header-right">
          <el-button @click="handleQuickInputsConfig" size="small" text>
            配置快捷语句
          </el-button>
          <el-button @click="handleReconfigure" type="primary" size="small">
            配置Agent
          </el-button>
        </div>
      </div>

      <!-- 对话界面 -->
      <div class="chat-container">
        <ChatInterface
            ref="chatInterfaceRef"
            @send-message="handleSendMessage"
        />
      </div>
    </div>

    <!-- 配置弹框 -->
    <ConfigDialog
        v-model="showConfigDialog"
        :model-config="modelConfig"
        @save="handleSaveConfig"
    />

    <!-- 快捷输入弹框 -->
    <QuickInputsDialog v-model="showQuickInputsDialog"/>
  </div>
</template>

<script setup lang="ts">
import {onMounted, ref} from 'vue'
import {ElMessage} from 'element-plus'
import ChatInterface from './components/ChatInterface.vue'
import ConfigDialog from './components/ConfigDialog.vue'
import QuickInputsDialog from './components/QuickInputsDialog.vue'
import {ChatBrowserAgent} from './agent/chat-agent'
import type {ModelClientConfig} from './agent/client/modelClient/modelClientConfig'
import {ModelClient} from './agent/client/modelClient/modelClient'

// 状态管理
const modelConfig = ref<ModelClientConfig>({
  type: 0, // ClientType.MODEL
  baseUrl: '',
  apiKey: '',
  modelName: ''
})
const isConfigured = ref(false)
const showConfigDialog = ref(false)
const showQuickInputsDialog = ref(false)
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
function handleSaveConfig(config: ModelClientConfig) {
  modelConfig.value = config
  checkConfiguration()

  // 重新创建agent实例
  if (isConfigured.value) {
    createAgent()
    ElMessage.success('配置已保存，可以开始使用了！')
  }
}


// 从本地存储加载配置
function loadConfiguration() {
  try {
    const config = localStorage.getItem('autopageflow-config')
    if (config) {
      const parsed = JSON.parse(config)
      modelConfig.value = {
        type: 0, // ClientType.MODEL
        baseUrl: parsed.baseUrl || '',
        apiKey: parsed.apiKey || '',
        modelName: parsed.modelName || ''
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

  currentAgent = new ChatBrowserAgent()

  // 创建并配置客户端
  const client = new ModelClient(modelConfig.value)
  currentAgent.setClient(client)

  // 设置回调函数
  currentAgent.setOnThinking((thinking: string) => {
    if (currentAssistantMessage && chatInterfaceRef.value) {
      // 更新思考过程到当前助手消息
      chatInterfaceRef.value.addThinking(currentAssistantMessage.id, thinking)
    }
  })

  currentAgent.setOnAction(() => {
    // 不再需要显示执行操作状态
  })

  currentAgent.setOnStepComplete(() => {
    // 不再需要显示步骤完成状态
  })

  currentAgent.setOnTaskComplete((message: string) => {
    if (currentAssistantMessage && chatInterfaceRef.value) {
      // 完成思考，显示最终结果
      chatInterfaceRef.value.finishThinking(currentAssistantMessage.id, `✅ ${message}`)
    }
    currentAssistantMessage = null
  })

  currentAgent.setOnError((error: Error) => {
    if (currentAssistantMessage && chatInterfaceRef.value) {
      // 显示错误信息
      chatInterfaceRef.value.finishThinking(currentAssistantMessage.id, `❌ 执行出错：${error.message}`)
    }
    currentAssistantMessage = null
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
    // 创建初始的助手消息用于显示思考过程
    if (chatInterfaceRef.value) {
      currentAssistantMessage = chatInterfaceRef.value.addAssistantResponse(
          '', // 空内容，等待thinking更新
          '正在思考如何执行您的指令...' // 初始thinking内容
      )
    }

    const agent = createAgent()

    // 异步执行任务
    agent.runTask(message).catch((error) => {
      console.error('Task execution failed:', error)
      if (chatInterfaceRef.value && currentAssistantMessage) {
        chatInterfaceRef.value.finishThinking(
            currentAssistantMessage.id,
            `❌ 任务执行失败：${error.message}`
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

// 快捷语句设置
function handleQuickInputsConfig() {
  showQuickInputsDialog.value = true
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

<style scoped>
.app-container {
  height: 100vh;
  width: 100vw;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow: hidden;
}

.main-container {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.header {
  background: white;
  border-bottom: 1px solid #e5e7eb;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  min-height: 44px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
}

.header-right {
  display: flex;
  gap: 4px;
}

.chat-container {
  flex: 1;
  overflow: hidden;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
}
</style>
