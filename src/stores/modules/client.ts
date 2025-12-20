import {defineStore} from 'pinia';
import {useStorage} from '@vueuse/core';
import type {ModelClientConfig} from '@/agent/client/modelClient/modelClientConfig';
import {defaultModelClientConfig} from '@/agent/client/modelClient/modelClientConfig';
import {ClientType} from '@/agent/client/clientConfig';

export const useClientStore = defineStore('client', () => {
    // 状态（自动持久化到 localStorage）
    const modelClientConfig = useStorage<ModelClientConfig>('modelClientConfig', defaultModelClientConfig);
    const selectedClientType = useStorage<ClientType>('selectedClientType', ClientType.MODEL);

    // get 方法
    const getModelClientConfig = () => {
        return modelClientConfig.value;
    };

    const getSelectedClientType = () => {
        return selectedClientType.value;
    };

    // set 方法
    const setModelClientConfig = (config: ModelClientConfig) => {
        modelClientConfig.value = config;
    };

    const setSelectedClientType = (type: ClientType) => {
        selectedClientType.value = type;
    };

    return {
        modelClientConfig,
        selectedClientType,
        getModelClientConfig,
        getSelectedClientType,
        setModelClientConfig,
        setSelectedClientType
    };
});
