/**
 * Response types for AI client implementations
 */

/**
 * Standard response structure from AI model
 * Contains both thinking process and action to execute
 */
export interface ModelResponse {
    /**
     * The AI's thinking process or reasoning
     */
    thinking: string

    /**
     * The action to execute (in XML or JSON format)
     */
    action: string
}
