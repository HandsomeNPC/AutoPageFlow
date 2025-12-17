<script setup lang="ts">
import {reactive, ref} from 'vue'
import {BrowserAgent} from './agent'
import type {ModelConfig, StepResult} from './agent/types'

// State
const task = ref('')
const apiKey = ref('')
const baseUrl = ref('https://api.openai.com/v1')
const modelName = ref('gpt-4')
const isRunning = ref(false)
const logs = reactive<Array<{ type: string; content: string; time: string }>>([]
)
const currentStep = ref(0)
const result = ref('')

let agent: BrowserAgent | null = null

// Add log entry
function addLog(type: string, content: string) {
  const time = new Date().toLocaleTimeString()
  logs.push({type, content, time})
  // Keep last 100 logs
  if (logs.length > 100) logs.shift()
}

// Start task
async function startTask() {
  if (!task.value.trim()) {
    alert('请输入任务描述')
    return
  }
  if (!apiKey.value.trim()) {
    alert('请输入 API Key')
    return
  }

  isRunning.value = true
  logs.length = 0
  currentStep.value = 0
  result.value = ''

  const modelConfig: Partial<ModelConfig> = {
    baseUrl: baseUrl.value,
    apiKey: apiKey.value,
    modelName: modelName.value
  }

  agent = new BrowserAgent(modelConfig, {}, {
    onStepStart: (step) => {
      currentStep.value = step
      addLog('step', `步骤 ${step} 开始`)
    },
    onThinking: (thinking) => {
      addLog('think', thinking)
    },
    onAction: (action) => {
      addLog('action', JSON.stringify(action, null, 2))
    },
    onStepComplete: (stepResult: StepResult) => {
      addLog('result', stepResult.message || '步骤完成')
    },
    onTaskComplete: (message) => {
      result.value = message
      addLog('complete', message)
    },
    onError: (error) => {
      addLog('error', error.message)
    }
  })

  try {
    addLog('info', `开始执行任务: ${task.value}`)
    const finalResult = await agent.run(task.value)
    result.value = finalResult
  } catch (error: any) {
    result.value = `错误: ${error.message}`
    addLog('error', error.message)
  } finally {
    isRunning.value = false
  }
}

// Stop task
function stopTask() {
  if (agent) {
    agent.stop()
    addLog('info', '任务已停止')
  }
  isRunning.value = false
}

// Get log class
function getLogClass(type: string) {
  const classes: Record<string, string> = {
    'step': 'log-step',
    'think': 'log-think',
    'action': 'log-action',
    'result': 'log-result',
    'complete': 'log-complete',
    'error': 'log-error',
    'info': 'log-info'
  }
  return classes[type] || ''
}
</script>

<template>
  <div class="container">
    <h1>AutoPageFlow</h1>

    <!-- 配置区域 -->
    <div class="config-section">
      <div class="form-group">
        <label>API Base URL</label>
        <input v-model="baseUrl" type="text" placeholder="https://api.openai.com/v1"/>
      </div>
      <div class="form-group">
        <label>API Key</label>
        <input v-model="apiKey" type="password" placeholder="sk-..."/>
      </div>
      <div class="form-group">
        <label>Model</label>
        <input v-model="modelName" type="text" placeholder="gpt-4"/>
      </div>
    </div>

    <!-- 任务输入 -->
    <div class="task-section">
      <div class="form-group">
        <label>任务描述</label>
        <textarea
            v-model="task"
            placeholder="请描述你想要完成的任务..."
            rows="3"
            :disabled="isRunning"
        ></textarea>
      </div>
      <div class="button-group">
        <button
            @click="startTask"
            :disabled="isRunning"
            class="btn-primary"
        >
          {{ isRunning ? '运行中...' : '开始执行' }}
        </button>
        <button
            @click="stopTask"
            :disabled="!isRunning"
            class="btn-danger"
        >
          停止
        </button>
      </div>
    </div>

    <!-- 状态显示 -->
    <div class="status-section" v-if="currentStep > 0">
      <div class="status-item">
        <span class="label">当前步骤:</span>
        <span class="value">{{ currentStep }}</span>
      </div>
      <div class="status-item" v-if="result">
        <span class="label">结果:</span>
        <span class="value">{{ result }}</span>
      </div>
    </div>

    <!-- 日志区域 -->
    <div class="log-section">
      <h3>执行日志</h3>
      <div class="log-container">
        <div
            v-for="(log, index) in logs"
            :key="index"
            :class="['log-item', getLogClass(log.type)]"
        >
          <span class="log-time">{{ log.time }}</span>
          <span class="log-type">[{{ log.type }}]</span>
          <pre class="log-content">{{ log.content }}</pre>
        </div>
        <div v-if="logs.length === 0" class="log-empty">
          暂无日志
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container {
  padding: 16px;
  max-width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

h1 {
  font-size: 20px;
  margin: 0 0 16px 0;
  color: #333;
}

h3 {
  font-size: 14px;
  margin: 0 0 8px 0;
  color: #666;
}

.config-section,
.task-section,
.status-section,
.log-section {
  margin-bottom: 16px;
}

.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  font-size: 12px;
  font-weight: 500;
  color: #555;
  margin-bottom: 4px;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 13px;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #4a90d9;
}

.form-group textarea {
  resize: vertical;
  min-height: 60px;
}

.button-group {
  display: flex;
  gap: 8px;
}

button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: opacity 0.2s;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #4a90d9;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #3a7fc8;
}

.btn-danger {
  background: #e74c3c;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #c0392b;
}

.status-section {
  background: #f8f9fa;
  padding: 12px;
  border-radius: 4px;
}

.status-item {
  display: flex;
  gap: 8px;
  margin-bottom: 4px;
}

.status-item:last-child {
  margin-bottom: 0;
}

.status-item .label {
  font-weight: 500;
  color: #666;
}

.status-item .value {
  color: #333;
}

.log-container {
  max-height: 300px;
  overflow-y: auto;
  background: #1e1e1e;
  border-radius: 4px;
  padding: 8px;
}

.log-item {
  font-size: 11px;
  padding: 4px 0;
  border-bottom: 1px solid #333;
  color: #ccc;
}

.log-item:last-child {
  border-bottom: none;
}

.log-time {
  color: #888;
  margin-right: 8px;
}

.log-type {
  font-weight: 500;
  margin-right: 8px;
}

.log-content {
  margin: 4px 0 0 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'Monaco', 'Consolas', monospace;
}

.log-step .log-type {
  color: #61afef;
}

.log-think .log-type {
  color: #c678dd;
}

.log-action .log-type {
  color: #e5c07b;
}

.log-result .log-type {
  color: #98c379;
}

.log-complete .log-type {
  color: #56b6c2;
}

.log-error .log-type {
  color: #e06c75;
}

.log-info .log-type {
  color: #abb2bf;
}

.log-empty {
  color: #666;
  text-align: center;
  padding: 20px;
}
</style>
