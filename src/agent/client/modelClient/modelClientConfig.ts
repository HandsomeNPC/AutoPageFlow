/**
 * Configuration for direct model API client (OpenAI-compatible)
 * Extends base client config with model-specific settings
 */

import type {IClientConfig} from '../clientConfig'
import {ClientType} from '../clientConfig'

/**
 * Model client configuration for OpenAI-compatible APIs
 * Supports OpenAI, Azure OpenAI, local models, and other compatible services
 */
export interface ModelClientConfig extends IClientConfig {
    type: ClientType.MODEL

    /**
     * API base URL (e.g., https://api.openai.com/v1)
     */
    baseUrl: string

    /**
     * API authentication key
     */
    apiKey: string

    /**
     * Model name to use for inference
     * Examples: gpt-4, gpt-4-turbo, gpt-3.5-turbo, claude-3-opus
     */
    modelName: string

    /**
     * Maximum number of tokens to generate
     * @default 4096
     */
    maxTokens?: number

    /**
     * Sampling temperature (0.0 - 2.0)
     * Lower values make output more focused and deterministic
     * @default 0.0
     */
    temperature?: number
}

/**
 * Default configuration for model client
 */
export const defaultModelClientConfig: ModelClientConfig = {
    type: ClientType.MODEL,
    name: 'OpenAI Model Client',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    modelName: 'gpt-4',
    maxTokens: 4096,
    temperature: 0.0
}
