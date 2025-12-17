/**
 * Chat-based Browser Agent for conversational web automation
 * Inspired by Open-AutoGLM's conversational interface
 */

import type {AgentConfig, Message, ModelConfig} from './types'
import {buildSystemPrompt} from '../config/prompts'
import {ModelClient} from './model'
import {doAction} from './actions'
import {type TabInfo} from './handler'
import {getAllTabsInfo} from './handler/tab'
// Import handlers to register them
import './handler/handler-registry'

// 扩展消息类型以支持思考过程
interface ChatMessage extends Message {
    role: 'user' | 'assistant' | 'system'
    content: string
    thinking?: string
    timestamp?: number
}

// 聊天Agent配置
interface ChatAgentConfig extends AgentConfig {
    maxSteps?: number
    enableThinking?: boolean
}

// 执行步骤结果
interface ChatStepResult {
    finished: boolean
    message: string
}

export class ChatBrowserAgent {
    private modelClient: ModelClient
    private config: ChatAgentConfig

    private context: ChatMessage[] = []
    private stepCount = 0
    private isRunning = false
    private lastStepMessage: string = ''

    // 标签页信息 - 包含所有打开的标签页
    private tabInfo: TabInfo[] = []


    // 回调函数
    private readonly onThinking?: (thinking: string) => void
    private readonly onAction?: (action: Record<string, any>) => void
    private readonly onStepComplete?: (result: ChatStepResult) => void
    private readonly onTaskComplete?: (message: string) => void
    private readonly onError?: (error: Error) => void

    constructor(
        modelConfig: Partial<ModelConfig> = {},
        agentConfig: Partial<ChatAgentConfig> = {},
        onThinking?: (thinking: string) => void,
        onAction?: (action: Record<string, any>) => void,
        onStepComplete?: (result: ChatStepResult) => void,
        onTaskComplete?: (message: string) => void,
        onError?: (error: Error) => void
    ) {
        this.modelClient = new ModelClient(modelConfig)
        this.config = {
            maxSteps: 50,
            enableThinking: true,
            verbose: true,
            ...agentConfig
        }

        this.onThinking = onThinking
        this.onAction = onAction
        this.onStepComplete = onStepComplete
        this.onTaskComplete = onTaskComplete
        this.onError = onError
    }

    /**
     * 执行用户的对话式任务
     */
    async runTask(task: string): Promise<string> {
        if (this.isRunning) {
            throw new Error('Agent is already running')
        }

        this.isRunning = true
        this.stepCount = 0
        this.lastStepMessage = ''

        // 如果 context 为空，则初始化系统提示词
        if (this.context.length === 0) {
            const systemPrompt = buildSystemPrompt()
            this.context.push({
                role: 'system',
                content: systemPrompt,
                timestamp: Date.now()
            })
        }

        try {
            // 执行第一步
            const result = await this.executeStep(task)

            if (result.finished) {
                return result.message || 'Task completed'
            }

            // 持续执行直到完成任务或达到最大步数
            while (this.stepCount < this.config.maxSteps && this.isRunning) {
                const stepResult = await this.executeStep()

                if (stepResult.finished) {
                    this.onTaskComplete?.(stepResult.message || 'Task completed')
                    return stepResult.message || 'Task completed'
                }
            }

            return 'Reached maximum steps limit'

        } catch (error) {
            this.onError?.(error as Error)
            throw error
        } finally {
            this.isRunning = false
        }
    }

    /**
     * 清空对话上下文
     */
    clearConversation(): void {
        this.context = []
        this.stepCount = 0
        this.lastStepMessage = ''
    }

    /**
     * 停止任务执行
     */
    stop(): void {
        this.isRunning = false
    }


    /**
     * 执行单个步骤
     */
    private async executeStep(userInput?: string): Promise<ChatStepResult> {
        this.stepCount++

        try {
            // 构建用户消息并添加到上下文
            await this.buildAndAddUserMessage(userInput, this.lastStepMessage)

            // 调用AI模型并解构响应
            const {thinking, action, rawContent} = await this.modelClient.request(this.context)

            // 触发思考过程
            this.onThinking?.(thinking)

            // 添加AI回复到上下文
            this.context.push({
                role: 'assistant',
                content: rawContent,
                thinking,
                timestamp: Date.now()
            })

            // 执行操作并获取结果
            const stepResult = await this.executeOperation(action)

            // 更新上一步消息
            this.lastStepMessage = stepResult.message

            this.onStepComplete?.(stepResult)
            return stepResult

        } catch (error) {
            const errorResult: ChatStepResult = {
                finished: false,
                message: `步骤执行失败: ${(error as Error).message}`
            }

            this.onError?.(error as Error)
            this.onStepComplete?.(errorResult)
            return errorResult
        }
    }

    /**
     * 执行操作
     */
    private async executeOperation(action: string | undefined): Promise<ChatStepResult> {
        if (!action) {
            return {
                finished: true,
                message: '无法解析有效动作，已停止执行'
            }
        }

        this.onAction?.({action})

        try {
            const resultMessage = doAction(action)
            return {
                finished: false,
                message: resultMessage
            }
        } catch (error) {
            return {
                finished: true,
                message: `执行操作失败: ${(error as Error).message}`
            }
        }
    }


    /**
     * 构建用户消息并添加到上下文
     */
    private async buildAndAddUserMessage(userInput?: string): Promise<void> {
        // 获取所有标签页信息
        this.tabInfo = await getAllTabsInfo()
        const tabsInfo = this.tabInfo.map(tab =>
            `Tab ${tab.id}: ${tab.title || 'Untitled'} (${tab.url}) - Active: ${tab.active}`
        ).join('\n')

        // 构建用户消息
        let messageContent = userInput || ''

        // 添加上一步执行结果
        if (this.lastStepMessage) {
            messageContent += `\n\n上一步执行结果：${this.lastStepMessage}`
        }

        // 添加所有标签页信息
        if (tabsInfo) {
            messageContent += `\n\n当前打开的标签页：\n${tabsInfo}`
        }

        // 添加用户消息到上下文
        this.context.push({
            role: 'user',
            content: messageContent,
            timestamp: Date.now()
        })
    }

    /**
     * 获取当前上下文历史
     */
    getContext(): ChatMessage[] {
        return [...this.context]
    }

    /**
     * 清空上下文
     */
    clearContext(): void {
        this.context = []
    }

    /**
     * 检查是否正在运行
     */
    isActive(): boolean {
        return this.isRunning
    }

    /**
     * 获取当前步骤数
     */
    getStepCount(): number {
        return this.stepCount
    }
}
