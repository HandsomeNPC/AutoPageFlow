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
    MAXKB = 'maxkb',      // MaxKB platform integration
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
}
