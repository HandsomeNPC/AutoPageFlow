import {defineStore} from 'pinia';
import {useStorage} from '@vueuse/core';

export interface QuickInputItem {
    name: string;
    prompt: string;
}

export const useQuickInputStore = defineStore('quickInput', () => {
    // 状态（自动持久化到 localStorage）
    const quickInputList = useStorage<QuickInputItem[]>('quickInputList', []);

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
