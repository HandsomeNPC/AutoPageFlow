/**
 * Model client for AI inference using OpenAI-compatible API
 */

import type {ModelClientMessage} from './client/modelClient/modelClientMessage'
import type {ModelResponse} from './client/clientResponse'
import type {ModelClientConfig} from './client/modelClient/modelClientConfig'

const defaultConfig: ModelClientConfig = {
    type: 0, // ClientType.MODEL
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    modelName: 'gpt-4',
    maxTokens: 4096,
    temperature: 0.0
}

export class ModelClient {
    private config: ModelClientConfig

    constructor(config: Partial<ModelClientConfig> = {}) {
        this.config = {...defaultConfig, ...config}
    }

    /**
     * Send a request to the AI model
     */
    async request(messages: ModelClientMessage[]): Promise<ModelResponse> {
        const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.config.apiKey}`
            },
            body: JSON.stringify({
                model: this.config.modelName,
                messages: messages,
                max_tokens: this.config.maxTokens,
                temperature: this.config.temperature,
                stream: false
            })
        })

        const data = await response.json()
        const content = data.choices[0].message?.content || ''
        const {thinking, action} = this.parseResponse(content)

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
     * Update configuration
     */
    updateConfig(config: Partial<ModelClientConfig>): void {
        this.config = {...this.config, ...config}
    }

}

