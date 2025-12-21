/**
 * Response from MaxKB chat open API
 */
export interface MaxkbChatOpenResponse {
    code: number
    message: string
    data: string  // chat_id
}
