<template>
  <div class="app-container">
    <!-- 顶部 -->
    <AppHeader
        @new-chat="handleNewChat"
        @update-client="handleUpdateClient"
    />

    <!-- 消息界面 -->
    <MessageView ref="messageViewRef"/>

    <!-- 底部输入 -->
    <AppFooter
        :is-processing="isProcessing"
        @send="handleSendMessage"
        @stop="handleStop"
    />
  </div>
</template>

<script setup lang="ts">
import {onMounted, ref} from 'vue'
import {ElMessage} from 'element-plus'
import AppHeader from '@/components/AppHeader.vue'
import MessageView from '@/components/MessageView.vue'
import AppFooter from '@/components/AppFooter.vue'
import {useClientStore} from '@/stores/modules/client'
import {ChatBrowserAgent} from '@/agent/chat-agent'
import {ModelClient} from '@/agent/client/modelClient/modelClient'
import type {ClientType} from '@/agent/client/clientConfig'

const clientStore = useClientStore()

// 状态
const isProcessing = ref(false)
const messageViewRef = ref<InstanceType<typeof MessageView>>()

let currentAgent: ChatBrowserAgent | null = null

// 创建 Agent 实例
const createAgent = () => {
  if (currentAgent) {
    currentAgent.stop()
  }

  currentAgent = new ChatBrowserAgent()

  // 创建并配置客户端
  const config = clientStore.getModelClientConfig()
  const client = new ModelClient(config)
  currentAgent.setClient(client)

  // 设置回调
  currentAgent.setOnThinking((thinking: string) => {
    messageViewRef.value?.updateLastMessage(`💭 ${thinking}`)
  })

  currentAgent.setOnTaskComplete((message: string) => {
    messageViewRef.value?.updateLastMessage(`✅ ${message}`)
    isProcessing.value = false
  })

  currentAgent.setOnError((error: Error) => {
    messageViewRef.value?.updateLastMessage(`❌ 执行出错：${error.message}`)
    isProcessing.value = false
    ElMessage.error('执行出错：' + error.message)
  })

  return currentAgent
}

// 检查配置
const checkConfiguration = () => {
  const config = clientStore.getModelClientConfig()
  return !!(config.apiKey?.trim() && config.baseUrl?.trim() && config.modelName?.trim())
}

// 处理发送消息
const handleSendMessage = async (message: string) => {
  if (!checkConfiguration()) {
    ElMessage.warning('请先配置 AI 模型')
    return
  }

  // 添加用户消息
  messageViewRef.value?.addMessage('user', message)

  // 添加助手消息占位
  messageViewRef.value?.addMessage('assistant', '正在思考...')
  isProcessing.value = true

  try {
    const agent = createAgent()
    agent.runTask(message).catch((error) => {
      console.error('Task execution failed:', error)
      messageViewRef.value?.updateLastMessage(`❌ 任务执行失败：${error.message}`)
      isProcessing.value = false
    })
  } catch (error) {
    console.error('Failed to send message:', error)
    messageViewRef.value?.updateLastMessage(`❌ 发送失败：${error}`)
    isProcessing.value = false
  }
}

// 停止处理
const handleStop = () => {
  if (currentAgent) {
    currentAgent.stop()
  }
  messageViewRef.value?.updateLastMessage('⏹️ 已停止')
  isProcessing.value = false
}

// 新建对话
const handleNewChat = () => {
  messageViewRef.value?.clearMessages()
  isProcessing.value = false
  if (currentAgent) {
    currentAgent.stop()
  }
  ElMessage.success('已创建新对话')
}

// 更新客户端
const handleUpdateClient = (clientType: ClientType) => {
  console.log('客户端已更新:', clientType)
}

// 页面加载
onMounted(() => {
  // 从 localStorage 加载配置到 store
  clientStore.loadFromLocalStorage()

  // 检查配置
  if (!checkConfiguration()) {
    ElMessage.info('请先配置 AI 模型')
  }
})
</script>

<style scoped>
.app-container {
  height: 100vh;
  width: 100vw;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--el-bg-color);
}
</style>
