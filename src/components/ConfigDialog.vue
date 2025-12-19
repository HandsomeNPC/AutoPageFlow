<template>
  <el-dialog
      v-model="dialogVisible"
      title="🤖 AutoPageFlow 配置"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="false"
      class="config-dialog"
  >
    <div class="config-content">
      <div class="config-header">
        <h3>配置AI模型设置</h3>
        <p>请配置您的AI模型参数以开始使用网页助手</p>
      </div>

      <el-form :model="configForm" :rules="rules" ref="configFormRef" label-position="top">
        <el-form-item label="API Base URL" prop="baseUrl">
          <el-input
              v-model="configForm.baseUrl"
              placeholder="https://api.openai.com/v1"
              type="url"
          />
          <div class="form-help-text">OpenAI API地址或兼容的API地址</div>
        </el-form-item>

        <el-form-item label="API Key" prop="apiKey">
          <el-input
              v-model="configForm.apiKey"
              placeholder="sk-..."
              type="password"
              show-password
              @paste="handlePaste"
          />
          <div class="form-help-text">您的API密钥，将安全保存在本地</div>
        </el-form-item>

        <el-form-item label="模型名称" prop="modelName">
          <el-input
              v-model="configForm.modelName"
              placeholder="输入模型名称"
              type="text"
          />
          <div class="form-help-text">支持的模型：gpt-4, gpt-3.5-turbo, claude-3-sonnet 等</div>
        </el-form-item>

      </el-form>

    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleReset">重置</el-button>
        <el-button
            type="primary"
            @click="handleSave"
            :loading="saving"
            :disabled="!isFormValid"
        >
          保存配置
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import {computed, reactive, ref, watch} from 'vue'
import type {FormInstance, FormRules} from 'element-plus'
import {ElMessage, ElMessageBox} from 'element-plus'
import type {ModelClientConfig} from '../agent/client/modelClient/modelClientConfig'
import {ClientType} from '../agent/client/clientConfig'

// 定义配置表单接口
interface ConfigForm {
  baseUrl: string
  apiKey: string
  modelName: string
}

// Props
interface Props {
  modelValue: boolean
  modelConfig?: ModelClientConfig
}

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'save': [config: ModelClientConfig]
  'cancel': []
}>()

const props = defineProps<Props>()

// 响应式数据
const dialogVisible = ref(props.modelValue)
const saving = ref(false)
const configFormRef = ref<FormInstance>()

// 表单数据
const configForm = reactive<ConfigForm>({
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  modelName: 'gpt-4'
})

// 表单验证规则
const rules: FormRules = {
  baseUrl: [
    {required: true, message: '请输入API Base URL', trigger: 'blur'},
    {type: 'url', message: '请输入有效的URL地址', trigger: 'blur'}
  ],
  apiKey: [
    {required: true, message: '请输入API Key', trigger: 'blur'},
    {min: 10, message: 'API Key长度至少为10个字符', trigger: 'blur'}
  ],
  modelName: [
    {required: true, message: '请输入模型名称', trigger: 'blur'}
  ]
}

// 计算属性
const isFormValid = computed(() => {
  return configForm.baseUrl &&
      configForm.apiKey &&
      configForm.apiKey.length >= 10 &&
      configForm.modelName
})

// 监听props变化
watch(() => props.modelValue, (val) => {
  dialogVisible.value = val
})

watch(() => props.modelConfig, (config) => {
  if (config) {
    configForm.baseUrl = config.baseUrl || 'https://api.openai.com/v1'
    configForm.apiKey = config.apiKey || ''
    configForm.modelName = config.modelName || 'gpt-4'
  }
}, {immediate: true})

// 监听弹框显示状态
watch(dialogVisible, (val) => {
  emit('update:modelValue', val)
})

// 处理粘贴事件
const handlePaste = (event: ClipboardEvent) => {
  event.preventDefault()
  const pasteData = event.clipboardData?.getData('text') || ''
  configForm.apiKey = pasteData.trim()

  ElMessage({
    message: 'API Key已粘贴',
    type: 'success',
    duration: 2000
  })
}

// 保存配置
const handleSave = async () => {
  if (!configFormRef.value) return

  try {
    // 验证表单
    await configFormRef.value.validate()

    saving.value = true

    const config: ModelClientConfig = {
      type: ClientType.MODEL,
      baseUrl: configForm.baseUrl,
      apiKey: configForm.apiKey,
      modelName: configForm.modelName
    }

    // 保存配置到本地存储
    localStorage.setItem('autopageflow-config', JSON.stringify(config))

    // 通知父组件
    emit('save', config)

    // 关闭弹框
    dialogVisible.value = false

    ElMessage.success('配置保存成功')
  } catch (error) {
    console.error('配置验证失败:', error)
  } finally {
    saving.value = false
  }
}

// 重置配置
const handleReset = async () => {
  try {
    await ElMessageBox.confirm(
        '确定要重置所有配置吗？',
        '确认重置',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
    )

    // 重置表单
    configForm.baseUrl = 'https://api.openai.com/v1'
    configForm.apiKey = ''
    configForm.modelName = 'gpt-4'

    // 清除本地存储
    localStorage.removeItem('autopageflow-config')

    ElMessage.success('配置已重置')
  } catch {
    // 用户取消重置
  }
}

// 取消配置
const handleCancel = () => {
  emit('cancel')
  dialogVisible.value = false
}

// 暴露方法
defineExpose({
  show: () => {
    dialogVisible.value = true
  },
  hide: () => {
    dialogVisible.value = false
  }
})
</script>

<style scoped>
.config-dialog :deep(.el-dialog) {
  border-radius: 12px;
}

.config-dialog :deep(.el-dialog__header) {
  padding: 20px 24px 10px;
  border-bottom: 1px solid #f0f0f0;
}

.config-dialog :deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.config-dialog :deep(.el-dialog__body) {
  padding: 20px 24px;
}

.config-dialog :deep(.el-dialog__footer) {
  padding: 10px 24px 20px;
  border-top: 1px solid #f0f0f0;
}

.config-content {
  min-height: 300px;
}

.config-header {
  text-align: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f5f5f5;
}

.config-header h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  color: #333;
  font-weight: 600;
}

.config-header p {
  margin: 0;
  color: #666;
  font-size: 14px;
  line-height: 1.5;
}

.form-help-text {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  line-height: 1.4;
}


.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.config-dialog :deep(.el-form-item__label) {
  font-weight: 500;
  color: #333;
}

.config-dialog :deep(.el-input__wrapper) {
  border-radius: 8px;
}
</style>
