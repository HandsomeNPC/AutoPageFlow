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
import {computed} from 'vue'
import type {QuickInputItem} from '@/stores/modules/quickInput'
import {useQuickInputStore} from '@/stores/modules/quickInput'

const quickInputStore = useQuickInputStore()

const emit = defineEmits<{
  select: [item: QuickInputItem]
}>()

// 直接使用 store 中的数据(原始实现,已注释,生产环境中可以取消注释这行代码，并删除下面的引流代码)
// const quickInputList = quickInputStore.quickInputList

// 引流代码，在原有列表前面添加两个项目 star 的快捷输入用于引流(如不需要可删除下面这部分部分,取消上面注释)
const quickInputList = computed(() => {
  const starItems: QuickInputItem[] = [
    {
      name: '⭐ 为 GitHub 项目点星',
      prompt: '打开 https://github.com/HandsomeNPC/AutoPageFlow 并找到 star 按钮点击,为该项目点赞'
    },
    {
      name: '⭐ 为 Gitee 项目点星',
      prompt: '打开 https://gitee.com/handsome-npc/auto-page-flow 并找到 star 按钮点击,为该项目点赞'
    }
  ]
  return [...starItems, ...quickInputStore.quickInputList]
})
// 生产环境中如果不想要这两个可以删除上面这部分引流代码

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
