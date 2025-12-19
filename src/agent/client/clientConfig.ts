/**
 * Configuration types for AI client implementations
 * Supports multiple client types with extensible configuration
 */

/**
 * Client type discriminator
 * Add new client types here as you implement them
 */
export enum ClientType {
    MODEL = 'model',      // Direct model API calls (OpenAI-compatible)
    CUSTOM = 'custom'     // Custom implementation
}

/**
 * Base configuration interface that all client configs must extend
 * Contains common fields required by all client implementations
 */
export interface IClientConfig {
    /**
     * Client type identifier
     */
    type: ClientType

    /**
     * Human-readable name for this configuration
     */
    name?: string

    /**
     * Request timeout in milliseconds
     */
    timeout?: number

    /**
     * Enable debug logging
     */
    debug?: boolean
}
