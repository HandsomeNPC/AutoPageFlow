<template>
  <el-dialog
      v-model="dialogVisible"
      title="Model Client 配置"
      width="90%"
      @close="handleClose"
  >
    <el-form :model="formData" label-width="120px">
      <el-form-item label="Base URL">
        <el-input
            v-model="formData.baseUrl"
            placeholder="例如: https://api.openai.com/v1"
            clearable
        />
      </el-form-item>

      <el-form-item label="API Key">
        <el-input
            v-model="formData.apiKey"
            type="password"
            placeholder="请输入 API Key"
            show-password
            clearable
        />
      </el-form-item>

      <el-form-item label="Model Name">
        <el-input
            v-model="formData.modelName"
            placeholder="例如: gpt-4, gpt-3.5-turbo"
            clearable
        />
      </el-form-item>

      <el-form-item label="Max Tokens">
        <el-input-number
            v-model="formData.maxTokens"
            :min="1"
            :max="100000"
            :step="100"
        />
      </el-form-item>

      <el-form-item label="Temperature">
        <el-slider
            v-model="formData.temperature"
            :min="0"
            :max="2"
            :step="0.1"
            show-input
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" @click="handleConfirm">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import {ref} from 'vue'
import {ElMessage} from 'element-plus'
import {useClientStore} from '@/stores/modules/client'
import type {ModelClientConfig} from '@/agent/client/modelClient/modelClientConfig'

const clientStore = useClientStore()

const dialogVisible = defineModel<boolean>('visible', {default: false})

const formData = ref<ModelClientConfig>({
  ...clientStore.getModelClientConfig()
})

const handleClose = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  // 验证必填项
  if (!formData.value.baseUrl.trim() || !formData.value.apiKey.trim() || !formData.value.modelName.trim()) {
    ElMessage.warning('请填写完整的配置信息')
    return
  }

  // 保存配置
  clientStore.setModelClientConfig(formData.value)
  ElMessage.success('配置保存成功')
  dialogVisible.value = false
}
</script>

<style scoped>
</style>
