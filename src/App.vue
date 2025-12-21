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
import {MaxkbClient} from '@/agent/client/maxkbClient/maxkbClient'
import {ClientType} from '@/agent/client/clientConfig'
import type {IClient} from '@/agent/client/client'

const clientStore = useClientStore()

// 状态
const isProcessing = ref(false)
const messageViewRef = ref<InstanceType<typeof MessageView>>()

// Agent 实例
const currentAgent = new ChatBrowserAgent()
let currentClientType: ClientType | null = null
let currentClient: IClient | null = null

// 初始化 Agent
function initAgent() {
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

  // 配置客户端
  createClient()
}

// 创建客户端（创建新实例并设置到 Agent）
function createClient() {
  const clientType = clientStore.getSelectedClientType()

  let client: IClient
  switch (clientType) {
    case ClientType.MODEL: {
      const config = clientStore.getModelClientConfig()
      client = new ModelClient(config)
      break
    }
    case ClientType.MAXKB: {
      const config = clientStore.getMaxkbClientConfig()
      client = new MaxkbClient(config)
      break
    }
    default:
      throw new Error(`未知的 client 类型: ${clientType}`)
  }

  currentAgent.setClient(client)
  currentClient = client
  currentClientType = clientStore.getSelectedClientType()
}

// 仅更新客户端配置
function updateClientConfig() {
  const clientType = clientStore.getSelectedClientType()
  switch (clientType) {
    case ClientType.MODEL: {
      const config = clientStore.getModelClientConfig()
      currentClient!.updateConfig(config)
      break
    }
    case ClientType.MAXKB: {
      const config = clientStore.getMaxkbClientConfig()
      currentClient!.updateConfig(config)
      break
    }
    default:
      throw new Error(`未知的 client 类型: ${clientType}`)
  }
}

// 处理发送消息
async function handleSendMessage(message: string) {
  // 添加用户消息
  messageViewRef.value?.addMessage('user', message)

  // 添加助手消息占位
  messageViewRef.value?.addMessage('assistant', '正在思考...')
  isProcessing.value = true

  try {
    await currentAgent.runTask(message)
  } catch (error) {
    console.error('Task execution failed:', error)
    messageViewRef.value?.updateLastMessage(`❌ 任务执行失败：${error}`)
  } finally {
    isProcessing.value = false
  }
}

// 停止处理
function handleStop() {
  currentAgent.stop()
  messageViewRef.value?.updateLastMessage('⏹️ 已停止')
  isProcessing.value = false
}

// 新建对话
function handleNewChat() {
  messageViewRef.value?.clearMessages()
  isProcessing.value = false
  currentAgent.stop()
  currentAgent.clearConversation()
  ElMessage.success('已创建新对话')
}

// 处理客户端更新
function handleUpdateClient(clientType: ClientType) {
  const selectedClientType = clientStore.getSelectedClientType()

  // 检查是否切换了客户端类型或客户端未初始化
  if (!currentClient || currentClientType !== selectedClientType) {
    // 切换了客户端类型或首次初始化，需要创建新对话
    ElMessage.info(`已切换到 ${clientType} 类型，创建新对话`)
    handleNewChat()
    createClient()
  } else {
    // 同类型客户端，只更新配置（不创建新实例）
    ElMessage.success('客户端配置已更新')
    updateClientConfig()
  }
}

// 页面加载
onMounted(() => {
  // 初始化 agent
  initAgent()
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
