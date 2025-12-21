/**
 * MaxKB platform client for AI inference
 * Implements the IClient interface for MaxKB platform API calls
 */

import type {ClientResponse} from '../clientResponse'
import {BaseClient} from '../client'
import {defaultMaxkbClientConfig, type MaxkbClientConfig} from './maxkbClientConfig'
import type {MaxkbChatOpenResponse} from './maxkbChatOpenResponse'
import type {MaxkbChatMessageResponse} from './maxkbChatMessageResponse'

export class MaxkbClient extends BaseClient<MaxkbClientConfig> {
    private chatId: string | null = null

    constructor(config: Partial<MaxkbClientConfig> = {}) {
        super({...defaultMaxkbClientConfig, ...config})
    }

    /**
     * Send a request to MaxKB platform
     * @param message User message content as string
     */
    async request(message: string): Promise<ClientResponse> {
        // If no chatId, open a new chat session
        if (!this.chatId) {
            await this.openChat()
        }

        // Send message to chat
        const response = await fetch(
            `${this.config.baseUrl}/application/chat_message/${this.chatId}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.config.apiKey}`
                },
                body: JSON.stringify({
                    message: message,
                    re_chat: false,
                    stream: false,
                    image_list: [],
                    document_list: [],
                    audio_list: [],
                    video_list: [],
                    other_list: [],
                    form_data: {}
                })
            }
        )

        const data: MaxkbChatMessageResponse = await response.json()

        if (data.code !== 200) {
            throw new Error(`MaxKB API error: ${data.message}`)
        }

        const content = data.data
        const {thinking, action} = this.parseResponse(content)

        return {
            thinking,
            action
        }
    }

    /**
     * Open a new chat session with MaxKB
     * @private
     */
    private async openChat(): Promise<void> {
        const response = await fetch(
            `${this.config.baseUrl}/application/${this.config.applicationId}/chat/open`,
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.config.apiKey}`
                }
            }
        )

        const data: MaxkbChatOpenResponse = await response.json()

        if (data.code !== 200) {
            throw new Error(`MaxKB API error: ${data.message}`)
        }

        this.chatId = data.data
    }

    /**
     * Parse the model response into thinking and action parts
     */
    private parseResponse(content: string): ClientResponse {
        // Check if content contains <answer> and </answer> tags
        if (content.includes('<answer>') && content.includes('</answer>')) {
            // Extract content between <answer> and </answer> tags
            const parts = content.split('<answer>')
            const thinkingPart = parts[0].trim()
            const actionPart = parts[1].split('</answer>')[0].trim()

            return {
                thinking: thinkingPart,
                action: actionPart
            }
        }

        // Fallback: no <answer> tags found, put content in thinking
        return {thinking: content, action: ''}
    }

    /**
     * Clear conversation history by resetting chat session
     */
    clearConversation(): void {
        this.chatId = null
    }
}
