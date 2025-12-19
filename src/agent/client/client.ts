/**
 * Generic client interface for AI inference
 * This interface defines the contract that all client implementations must follow
 */

import type {ModelResponse} from './clientResponse'
import type {Message} from './modelClient/modelClientMessage'
import type {IClientConfig} from './clientConfig'

/**
 * Generic client interface supporting multiple implementation strategies
 * Implementations can include:
 * - Direct model API calls (OpenAI, Anthropic, etc.)
 * - Coze platform integration
 * - MaxKB integration
 * - Custom middleware services
 */
export interface IClient<T extends IClientConfig = IClientConfig> {
    /**
     * Get current configuration
     */
    getConfig(): T

    /**
     * Update configuration
     * @param config Partial configuration to update
     */
    updateConfig(config: Partial<T>): void

    /**
     * Send a request to the AI service
     * @param message Single message to send
     * @returns Model response with thinking and action parts
     */
    request(message: Message): Promise<ModelResponse>

    /**
     * Clear conversation history
     */
    clearConversation(): void
}

/**
 * Abstract base class for client implementations
 * Provides common functionality for all clients
 */
export abstract class BaseClient<T extends IClientConfig> implements IClient<T> {
    protected config: T

    constructor(config: T) {
        this.config = config
    }

    getConfig(): T {
        return {...this.config}
    }

    updateConfig(config: Partial<T>): void {
        this.config = {...this.config, ...config} as T
    }

    abstract request(message: Message): Promise<ModelResponse>

    /**
     * Clear conversation history
     * Default implementation does nothing - override in subclasses if needed
     */
    clearConversation(): void {
        // Default: no-op
    }
}
