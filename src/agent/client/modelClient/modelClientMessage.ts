/**
 * Message types for ModelClient conversations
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
