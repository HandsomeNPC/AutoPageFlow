<template>
  <el-dialog
      v-model="dialogVisible"
      title="MaxKB Client 配置"
      width="90%"
      @close="handleClose"
  >
    <el-form :model="formData" label-width="120px">
      <el-form-item label="Base URL">
        <el-input
            v-model="formData.baseUrl"
            placeholder="例如: https://maxkb.example.com"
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

      <el-form-item label="Application ID">
        <el-input
            v-model="formData.applicationId"
            placeholder="请输入应用 ID"
            clearable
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
import type {MaxkbClientConfig} from '@/agent/client/maxkbClient/maxkbClientConfig'

const clientStore = useClientStore()

const dialogVisible = defineModel<boolean>('visible', {default: false})

const formData = ref<MaxkbClientConfig>({
  ...clientStore.getMaxkbClientConfig()
})

const handleClose = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  // 验证必填项
  if (!formData.value.baseUrl.trim() || !formData.value.apiKey.trim() || !formData.value.applicationId.trim()) {
    ElMessage.warning('请填写完整的配置信息')
    return
  }

  // 保存配置
  clientStore.setMaxkbClientConfig(formData.value)
  ElMessage.success('配置保存成功')
  dialogVisible.value = false
}
</script>

<style scoped>
</style>
