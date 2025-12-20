import {defineStore} from 'pinia';
import {ref} from 'vue';
import type {ModelClientConfig} from '@/agent/client/modelClient/modelClientConfig';
import {defaultModelClientConfig} from '@/agent/client/modelClient/modelClientConfig';
import {ClientType} from '@/agent/client/clientConfig';

export const useClientStore = defineStore('client', () => {
    // 状态
    const modelClientConfig = ref<ModelClientConfig>({...defaultModelClientConfig});
    const selectedClientType = ref<ClientType>(ClientType.MODEL);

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
