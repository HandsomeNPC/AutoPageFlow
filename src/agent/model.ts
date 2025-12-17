/**
 * Model client for AI inference using OpenAI-compatible API
 */

import type {Message, ModelConfig, ModelResponse} from './types'

const defaultConfig: ModelConfig = {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    modelName: 'gpt-4',
    maxTokens: 4096,
    temperature: 0.0
}

export class ModelClient {
    private config: ModelConfig

    constructor(config: Partial<ModelConfig> = {}) {
        this.config = {...defaultConfig, ...config}
    }

    /**
     * Send a request to the AI model
     */
    async request(messages: Message[]): Promise<ModelResponse> {
        if (!this.config.apiKey) {
            throw new Error('API Key is required')
        }

        console.log('Sending API request to:', this.config.baseUrl)
        console.log('Model:', this.config.modelName)
        console.log('Messages count:', messages.length)

        try {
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

            console.log('Response status:', response.status)
            console.log('Response headers:', Object.fromEntries(response.headers.entries()))

            if (!response.ok) {
                const errorText = await response.text()
                console.error('API Error Response:', errorText)
                throw new Error(`API request failed: ${response.status} ${response.statusText}. Details: ${errorText}`)
            }

            const data = await response.json()
            console.log('API Response data:', data)

            if (!data.choices || !data.choices[0]) {
                throw new Error('Invalid API response: no choices returned')
            }

            const content = data.choices[0].message?.content || ''
            console.log('Generated content length:', content.length)

            const {thinking, action} = this.parseResponse(content)

            return {
                thinking,
                action,
                rawContent: content
            }
        } catch (error) {
            console.error('Model request error:', error)
            throw error
        }
    }

    /**
     * Parse the model response into thinking and action parts
     */
    private parseResponse(content: string): { thinking: string; action: string } {
        // Rule 1: Check for finish(message=
        if (content.includes('finish(message=')) {
            const parts = content.split('finish(message=')
            const thinking = parts[0].trim()
            const action = 'finish(message=' + parts[1]
            return {thinking, action}
        }

        // Rule 2: Check for do(action=
        if (content.includes('do(action=')) {
            const parts = content.split('do(action=')
            const thinking = parts[0].trim()
            const action = 'do(action=' + parts[1]
            return {thinking, action}
        }

        // Rule 3: Fallback to XML tag parsing
        if (content.includes('<answer>')) {
            const parts = content.split('<answer>')
            const thinking = parts[0].replace('<think>', '').replace('</think>', '').trim()
            const action = parts[1].replace('</answer>', '').trim()
            return {thinking, action}
        }

        // Rule 4: No markers found
        return {thinking: '', action: content}
    }

    /**
     * Update configuration
     */
    updateConfig(config: Partial<ModelConfig>): void {
        this.config = {...this.config, ...config}
    }

    /**
     * Get current configuration
     */
    getConfig(): ModelConfig {
        return {...this.config}
    }
}

/**
 * Message builder helper
 */
export class MessageBuilder {
    static createSystemMessage(content: string): Message {
        return {role: 'system', content}
    }

    static createUserMessage(text: string): Message {
        return {role: 'user', content: text}
    }

    static createAssistantMessage(content: string): Message {
        return {role: 'assistant', content}
    }

    static buildPageInfo(url: string, title: string, html: string = ''): string {
        return JSON.stringify({
            current_url: url,
            page_title: title,
            html_content: html
        }, null, 2)
    }
}
