/**
 * MaxKB API type definitions
 */

/**
 * Response from MaxKB chat open API
 */
export interface MaxkbChatOpenResponse {
    code: number
    message: string
    data: string  // chat_id
}

/**
 * Response from MaxKB chat message API
 */
export interface MaxkbChatMessageResponse {
    code: number
    message: string
    data: string  // AI response content
}

/**
 * Request body for MaxKB chat message API
 */
export interface MaxkbChatMessageRequest {
    message: string
    re_chat: boolean
    stream: boolean
    image_list: string[]
    document_list: string[]
    audio_list: string[]
    video_list: string[]
    other_list: string[]
    form_data: Record<string, any>
}
