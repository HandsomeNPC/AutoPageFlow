import {defineStore} from 'pinia';
import {computed, ref} from 'vue';

export const useAppStore = defineStore('app', () => {
    // 状态
    const count = ref<number>(0);
    const name = ref<string>('AutoPageFlow');

    // 计算属性
    const doubleCount = computed(() => count.value * 2);
    const displayName = computed(() => `${name.value} - ${count.value}`);

    // 方法
    const increment = () => {
        count.value++;
    };

    const decrement = () => {
        count.value--;
    };

    const reset = () => {
        count.value = 0;
    };

    const setCount = (value: number) => {
        count.value = value;
    };

    const setName = (value: string) => {
        name.value = value;
    };

    return {
        count,
        name,
        doubleCount,
        displayName,
        increment,
        decrement,
        reset,
        setCount,
        setName
    };
});
