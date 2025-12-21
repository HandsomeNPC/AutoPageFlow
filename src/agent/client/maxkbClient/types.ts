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
 * Answer item in MaxKB response
 */
export interface MaxkbAnswerItem {
    content: string
    reasoning_content: string
}

/**
 * Data structure in MaxKB chat message response
 */
export interface MaxkbChatMessageData {
    chat_id: string
    id: string
    operate: boolean
    content: string
    is_end: boolean
    reasoning_content: string
    answer_list: MaxkbAnswerItem[]
    completion_tokens: number
    prompt_tokens: number
}

/**
 * Response from MaxKB chat message API
 */
export interface MaxkbChatMessageResponse {
    code: number
    message: string
    data: MaxkbChatMessageData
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
