/**
 * Model client for AI inference using OpenAI-compatible API
 * Implements the IClient interface for direct model API calls
 */

import type {ModelResponse} from '../clientResponse'
import type {Message} from './modelClientMessage'
import {BaseClient} from '../client'
import {defaultModelClientConfig, type ModelClientConfig} from './modelClientConfig'
import {buildSystemPrompt} from './modelClientSystemPrompt'

export class ModelClient extends BaseClient<ModelClientConfig> {
    private context: Message[] = []

    constructor(config: Partial<ModelClientConfig> = {}) {
        super({...defaultModelClientConfig, ...config})
    }

    /**
     * Send a request to the AI model
     */
    async request(message: Message): Promise<ModelResponse> {
        // 如果 context 为空，则初始化系统提示词
        if (this.context.length === 0) {
            const systemPrompt = buildSystemPrompt()
            this.context.push({
                role: 'system',
                content: systemPrompt
            })
        }

        // Add new message to context
        this.context.push(message)

        const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.config.apiKey}`
            },
            body: JSON.stringify({
                model: this.config.modelName,
                messages: this.context,
                max_tokens: this.config.maxTokens,
                temperature: this.config.temperature,
                stream: false
            })
        })

        const data = await response.json()
        const content = data.choices[0].message?.content || ''
        const {thinking, action} = this.parseResponse(content)

        // 添加 assistant 回复到 context
        this.context.push({
            role: 'assistant',
            content: content
        })

        return {
            thinking,
            action
        }
    }

    /**
     * Parse the model response into thinking and action parts
     */
    private parseResponse(content: string): { thinking: string; action: string } {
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
     * Clear conversation history
     */
    clearConversation(): void {
        this.context = []
    }
}
