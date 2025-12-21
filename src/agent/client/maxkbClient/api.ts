/**
 * MaxKB API methods
 */

import request from '@/utils/request'
import type {MaxkbChatMessageRequest, MaxkbChatMessageResponse, MaxkbChatOpenResponse} from './types'

/**
 * Open a new chat session
 * @param baseUrl MaxKB platform base URL
 * @param apiKey API key for authentication
 * @param applicationId Application ID
 * @returns Chat ID
 */
export async function openChat(
    baseUrl: string,
    apiKey: string,
    applicationId: string
): Promise<string> {
    const data: MaxkbChatOpenResponse = await request.get(
        `${baseUrl}/api/application/${applicationId}/chat/open`,
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': apiKey
            }
        }
    )

    console.log(data)

    if (data.code !== 200) {
        throw new Error(`MaxKB API error: ${data.message}`)
    }

    return data.data
}

/**
 * Send a message to chat
 * @param baseUrl MaxKB platform base URL
 * @param apiKey API key for authentication
 * @param chatId Chat ID
 * @param requestBody Request body
 * @returns AI response content
 */
export async function sendChatMessage(
    baseUrl: string,
    apiKey: string,
    chatId: string,
    requestBody: MaxkbChatMessageRequest
): Promise<string> {
    const response: MaxkbChatMessageResponse = await request.post(
        `${baseUrl}/api/application/chat_message/${chatId}`,
        requestBody,
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': apiKey
            }
        }
    )

    if (response.code !== 200) {
        throw new Error(`MaxKB API error: ${response.message}`)
    }

    return response.data.content
}
