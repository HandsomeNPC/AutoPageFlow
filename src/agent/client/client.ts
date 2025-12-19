/**
 * Generic client interface for AI inference
 * This interface defines the contract that all client implementations must follow
 */

import type {ClientResponse} from './clientResponse'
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
     * @param message User message content as string
     * @returns Client response with thinking and action parts
     */
    request(message: string): Promise<ClientResponse>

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

    abstract request(message: string): Promise<ClientResponse>

    /**
     * Clear conversation history
     * Default implementation does nothing - override in subclasses if needed
     */
    clearConversation(): void {
        // Default: no-op
    }
}
