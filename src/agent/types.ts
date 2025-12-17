/**
 * Type definitions for the browser automation agent
 */

export interface ModelConfig {
    baseUrl: string
    apiKey: string
    modelName: string
    maxTokens: number
    temperature: number
}

export interface AgentConfig {
    maxSteps: number
    verbose: boolean
    systemPrompt: string
}

export interface ModelResponse {
    thinking: string
    action: string
    rawContent: string
}

export interface ActionResult {
    success: boolean
    shouldFinish: boolean
    message?: string
    data?: any
}

export interface StepResult {
    success: boolean
    finished: boolean
    action: Record<string, any> | null
    thinking: string
    message?: string
}

export interface PageInfo {
    url: string
    title: string
    html: string
}

export interface Message {
    role: 'system' | 'user' | 'assistant'
    content: string
}
