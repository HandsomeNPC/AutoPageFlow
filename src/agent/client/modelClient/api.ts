/**
 * Model client API methods
 */

import axios from 'axios'
import type {ChatCompletionRequest, ChatCompletionResponse} from './types'

/**
 * Send a chat completion request to OpenAI-compatible API
 * @param baseUrl API base URL
 * @param apiKey API authentication key
 * @param requestBody Request body
 * @returns AI response content
 */
export async function sendChatCompletion(
    baseUrl: string,
    apiKey: string,
    requestBody: ChatCompletionRequest
): Promise<string> {
    const data: ChatCompletionResponse = await axios.post(
        `${baseUrl}/chat/completions`,
        requestBody,
        {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            }
        }
    )

    return data.choices[0].message?.content || ''
}
