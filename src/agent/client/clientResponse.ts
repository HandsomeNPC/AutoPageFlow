/**
 * Response types for AI client implementations
 */

/**
 * Standard response structure from AI client
 * Contains both thinking process and action to execute
 */
export interface ClientResponse {
    /**
     * The AI's thinking process or reasoning
     */
    thinking: string

    /**
     * The action to execute (in XML or JSON format)
     */
    action: string
}
