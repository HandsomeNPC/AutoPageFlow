/**
 * Response from MaxKB chat message API
 */
export interface MaxkbChatMessageResponse {
    code: number
    message: string
    data: string  // AI response content
}
