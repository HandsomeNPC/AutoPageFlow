/**
 * MaxKB platform client for AI inference
 * Implements the IClient interface for MaxKB platform API calls
 */

import type {ClientResponse} from '../clientResponse'
import {BaseClient} from '../client'
import {defaultMaxkbClientConfig, type MaxkbClientConfig} from './maxkbClientConfig'
import {openChat, sendChatMessage} from './api'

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
            this.chatId = await openChat(
                this.config.baseUrl,
                this.config.apiKey,
                this.config.applicationId
            )
        }

        // Send message to chat
        const content = await sendChatMessage(
            this.config.baseUrl,
            this.config.apiKey,
            this.chatId,
            {
                message: message,
                re_chat: false,
                stream: false,
                image_list: [],
                document_list: [],
                audio_list: [],
                video_list: [],
                other_list: [],
                form_data: {}
            }
        )

        const {thinking, action} = this.parseResponse(content)

        return {
            thinking,
            action
        }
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
