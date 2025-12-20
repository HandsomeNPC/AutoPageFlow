import {defineStore} from 'pinia';
import {ref} from 'vue';

export interface QuickInputItem {
    name: string;
    prompt: string;
}

export const useQuickInputStore = defineStore('quickInput', () => {
    // 状态
    const quickInputList = ref<QuickInputItem[]>([]);

    // get 方法
    const getQuickInputList = () => {
        return quickInputList.value;
    };

    // set 方法
    const setQuickInputList = (list: QuickInputItem[]) => {
        quickInputList.value = list;
    };

    return {
        quickInputList,
        getQuickInputList,
        setQuickInputList
    };
});
