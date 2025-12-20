<template>
  <div v-if="quickInputList.length > 0" class="quick-input-selector">
    <button
        v-for="(item, index) in quickInputList"
        :key="index"
        @click="handleSelect(item)"
        class="quick-input-btn"
        :title="item.prompt"
    >
      {{ item.name }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type {QuickInputItem} from '@/stores/modules/quickInput'
import {useQuickInputStore} from '@/stores/modules/quickInput'

const quickInputStore = useQuickInputStore()

const emit = defineEmits<{
  select: [item: QuickInputItem]
}>()

// 直接使用 store 中的数据
const quickInputList = quickInputStore.quickInputList

// 选择快捷输入
const handleSelect = (item: QuickInputItem) => {
  emit('select', item)
}
</script>

<style scoped>
.quick-input-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 0;
}

.quick-input-btn {
  padding: 6px 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.2);
}

.quick-input-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.quick-input-btn:active {
  transform: translateY(0);
}
</style>
