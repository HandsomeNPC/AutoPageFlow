/**
 * Model client type definitions
 */

/**
 * Message structure for AI conversation
 * Follows the standard chat completion message format
 */
export interface ModelClientMessage {
    /**
     * Role of the message sender
     */
    role: 'system' | 'user' | 'assistant'

    /**
     * Content of the message
     */
    content: string
}

/**
 * Request body for OpenAI-compatible chat completion API
 */
export interface ChatCompletionRequest {
    model: string
    messages: ModelClientMessage[]
    max_tokens?: number
    temperature?: number
    stream: boolean
}

/**
 * Response from OpenAI-compatible chat completion API
 */
export interface ChatCompletionResponse {
    choices: Array<{
        message?: {
            content: string
        }
    }>
}
