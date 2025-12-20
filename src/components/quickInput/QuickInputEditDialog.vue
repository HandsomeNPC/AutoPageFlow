<template>
  <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑快捷输入' : '新建快捷输入'"
      width="90%"
      @close="handleClose"
  >
    <el-form :model="formData" label-width="80px">
      <el-form-item label="名称">
        <el-input
            v-model="formData.name"
            placeholder="请输入快捷输入名称"
            clearable
        />
      </el-form-item>
      <el-form-item label="提示词">
        <el-input
            v-model="formData.prompt"
            type="textarea"
            :rows="6"
            placeholder="请输入提示词内容"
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
import {ref, watch} from 'vue'
import type {QuickInputItem} from '@/stores/modules/quickInput'

interface Props {
  item?: QuickInputItem
  isEdit?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isEdit: false
})

const dialogVisible = defineModel<boolean>('visible', {default: false})

const emit = defineEmits<{
  confirm: [item: QuickInputItem]
}>()

const formData = ref<QuickInputItem>({
  name: '',
  prompt: ''
})

// 监听弹框打开
watch(dialogVisible, (val) => {
  if (val && props.item) {
    // 编辑模式，填充数据
    formData.value = {...props.item}
  } else if (val) {
    // 新建模式，清空数据
    formData.value = {
      name: '',
      prompt: ''
    }
  }
})

const handleClose = () => {
  dialogVisible.value = false
}

const handleConfirm = () => {
  if (!formData.value.name.trim() || !formData.value.prompt.trim()) {
    return
  }
  emit('confirm', {...formData.value})
  dialogVisible.value = false
}
</script>

<style scoped>
</style>
