/**
 * Chat-based Browser Agent for conversational web automation
 * Inspired by Open-AutoGLM's conversational interface
 */

import type {AgentConfig, Message, ModelConfig, StepResult} from './types'
import {buildChatPrompt} from '../config/prompts'
import {ModelClient} from './model'
import {getPageInfo} from './cdp'
import {parseAction} from './actions'
import {ActionExecutor} from './action-executor'
import {type TabInfo} from './handler'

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
    autoScreenshot?: boolean
}

// 执行步骤结果
interface ChatStepResult {
    success: boolean
    finished: boolean
    thinking?: string
    action?: Record<string, any>
    message?: string
    screenshot?: string
    pageInfo?: Record<string, any>
}

export class ChatBrowserAgent {
    private modelClient: ModelClient
    private actionExecutor: ActionExecutor
    private config: ChatAgentConfig

    private context: ChatMessage[] = []
    private stepCount = 0
    private isRunning = false

    // 标签页信息 - 包含所有打开的标签页
    private tabInfo: TabInfo[] = []

    // 回调函数
    private onThinking?: (thinking: string) => void
    private onAction?: (action: Record<string, any>) => void
    private onStepComplete?: (result: ChatStepResult) => void
    private onTaskComplete?: (message: string) => void
    private onError?: (error: Error) => void
    private onScreenshot?: (screenshot: string) => void

    constructor(
        modelConfig: Partial<ModelConfig> = {},
        agentConfig: Partial<ChatAgentConfig> = {},
        callbacks: {
            onThinking?: (thinking: string) => void
            onAction?: (action: Record<string, any>) => void
            onStepComplete?: (result: ChatStepResult) => void
            onTaskComplete?: (message: string) => void
            onError?: (error: Error) => void
            onScreenshot?: (screenshot: string) => void
        } = {}
    ) {
        this.modelClient = new ModelClient(modelConfig)
        this.config = {
            maxSteps: 50,
            enableThinking: true,
            autoScreenshot: true,
            verbose: true,
            ...agentConfig
        }

        this.onThinking = callbacks.onThinking
        this.onAction = callbacks.onAction
        this.onStepComplete = callbacks.onStepComplete
        this.onTaskComplete = callbacks.onTaskComplete
        this.onError = callbacks.onError
        this.onScreenshot = callbacks.onScreenshot

        this.actionExecutor = new ActionExecutor()

        // 初始化标签页信息
        this.refreshTabInfo()
    }

    /**
     * 执行用户的对话式任务
     */
    async runTask(task: string): Promise<string> {
        if (this.isRunning) {
            throw new Error('Agent is already running')
        }

        this.isRunning = true
        this.context = []
        this.stepCount = 0

        try {
            // 构建系统提示词
            const systemPrompt = this.buildSystemPrompt()
            this.context.push({
                role: 'system',
                content: systemPrompt,
                timestamp: Date.now()
            })

            // 执行第一步
            const result = await this.executeStep(task, true)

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
     * 停止任务执行
     */
    stop(): void {
        this.isRunning = false
    }

    /**
     * 构建系统提示词
     */
    private buildSystemPrompt(): string {
        const today = new Date()
        const formattedDate = today.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        })

        return buildChatPrompt(formattedDate)
    }

    /**
     * 执行单个步骤
     */
    private async executeStep(userInput?: string, isFirstStep: boolean = false): Promise<ChatStepResult> {
        this.stepCount++

        try {
            // 获取当前页面信息
            let pageInfo: Record<string, any> = {}
            let screenshot: string = ''

            if (this.config.autoScreenshot && !isFirstStep) {
                try {
                    pageInfo = await getPageInfo()
                    screenshot = await this.captureScreenshot()
                    this.onScreenshot?.(screenshot)
                } catch (error) {
                    console.warn('Failed to capture screenshot:', error)
                }
            }

            // 构建用户消息
            let messageContent = userInput || ''

            if (pageInfo.title) {
                messageContent += `\n\n当前页面信息：\n标题: ${pageInfo.title}\n网址: ${pageInfo.url || '未知'}`
            }

            // 添加用户消息到上下文
            this.context.push({
                role: 'user',
                content: messageContent,
                timestamp: Date.now()
            })

            // 调用AI模型
            const response = await this.modelClient.request(this.context)

            // 解析响应
            const parsed = this.parseResponse(response.rawContent)

            if (parsed.thinking) {
                this.onThinking?.(parsed.thinking)
            }

            const stepResult: ChatStepResult = {
                success: true,
                finished: false,
                thinking: parsed.thinking,
                action: parsed.action,
                screenshot,
                pageInfo
            }

            // 执行动作
            if (parsed.action) {
                this.onAction?.(parsed.action)

                try {
                    const actionResult = await this.executeAction(parsed.action)
                    stepResult.success = actionResult.success
                    stepResult.message = actionResult.message

                    if (actionResult.finished) {
                        stepResult.finished = true
                        stepResult.message = actionResult.message
                    }
                } catch (error) {
                    stepResult.success = false
                    stepResult.message = `执行操作失败: ${(error as Error).message}`
                }
            } else {
                // 没有有效动作时，停止执行
                stepResult.finished = true
                stepResult.success = false
                stepResult.message = '无法解析有效动作，已停止执行'
            }

            // 添加AI回复到上下文
            let assistantContent: string
            if (parsed.action) {
                assistantContent = `我将执行: ${JSON.stringify(parsed.action)}`
            } else if (parsed.thinking) {
                assistantContent = parsed.thinking
            } else {
                assistantContent = '无法解析动作，请重试'
            }

            this.context.push({
                role: 'assistant',
                content: assistantContent,
                thinking: parsed.thinking,
                timestamp: Date.now()
            })

            this.onStepComplete?.(stepResult)
            return stepResult

        } catch (error) {
            const errorResult: ChatStepResult = {
                success: false,
                finished: false,
                message: `步骤执行失败: ${(error as Error).message}`
            }

            this.onError?.(error as Error)
            this.onStepComplete?.(errorResult)
            return errorResult
        }
    }

    /**
     * 解析AI响应
     */
    private parseResponse(content: string): {
        thinking?: string
        action?: Record<string, any>
        content?: string
    } {
        const result: {
            thinking?: string
            action?: Record<string, any>
            content?: string
        } = {}

        // 尝试解析思考过程
        const thinkingMatch = content.match(/💭\s*([^💭\n]*?)(?=\n<answer>|$)/s)
        if (thinkingMatch) {
            result.thinking = thinkingMatch[1].trim()
        }

        // 尝试解析动作
        const answerMatch = content.match(/<answer>\s*(.*?)\s*<\/answer>/s)
        if (answerMatch) {
            const actionContent = answerMatch[1].trim()
            try {
                result.action = parseAction(actionContent)
            } catch (error) {
                console.error('动作解析失败:', error)
                // 尝试从 "我将执行: ..." 格式中提取动作
                const execMatch = content.match(/我将执行:\s*(\{.*\}|[^.]+)/)
                if (execMatch) {
                    try {
                        const actionStr = execMatch[1].trim()
                        if (actionStr.startsWith('{')) {
                            result.action = JSON.parse(actionStr)
                        } else {
                            result.action = {_metadata: 'do', action: actionStr}
                        }
                    } catch (parseError) {
                        result.action = null
                    }
                } else {
                    result.action = null
                }
            }
        } else {
            // 如果没有 <answer> 标签，尝试解析 "我将执行: ..." 格式
            const execMatch = content.match(/我将执行:\s*(\{.*\}|[^.]+)/)
            if (execMatch) {
                try {
                    const actionStr = execMatch[1].trim()
                    if (actionStr === 'undefined' || actionStr === 'null') {
                        result.action = null
                    } else if (actionStr.startsWith('{')) {
                        result.action = JSON.parse(actionStr)
                    } else {
                        result.action = {_metadata: 'do', action: actionStr}
                    }
                } catch (parseError) {
                    result.action = null
                }
            } else {
                result.action = null
            }
        }

        result.content = content

        return result
    }

    /**
     * 刷新标签页信息
     */
    private async refreshTabInfo(): Promise<void> {
        try {
            this.tabInfo = await this.actionExecutor.getAllTabs()
        } catch (error) {
            console.error('Failed to refresh tab info:', error)
        }
    }

    /**
     * 获取当前标签页信息
     */
    getTabInfo(): TabInfo[] {
        return [...this.tabInfo]
    }

    /**
     * 切换到指定标签页
     */
    async switchToTab(tabId: number): Promise<void> {
        await this.actionExecutor.switchToTab(tabId)
        await this.refreshTabInfo()
    }

    /**
     * 执行具体动作
     */
    private async executeAction(action: Record<string, any>): Promise<StepResult> {
        try {
            // 刷新标签页信息
            await this.refreshTabInfo()

            // 执行动作，传入标签页上下文
            const result = await this.actionExecutor.execute(action, { tabInfo: this.tabInfo })

            // 如果是标签页相关动作，刷新标签页信息
            if (action.action === 'NewTab' || action.action === 'CloseTab' || action.action === 'SwitchTab') {
                await this.refreshTabInfo()
            }

            return {
                success: result.success,
                finished: result.finished,
                message: result.message,
                action
            }
        } catch (error) {
            return {
                success: false,
                finished: false,
                message: `执行失败: ${(error as Error).message}`,
                action
            }
        }
    }

    /**
     * 捕获截图
     */
    private async captureScreenshot(): Promise<string> {
        try {
            return await this.actionExecutor.captureScreenshot()
        } catch (error) {
            console.warn('Screenshot capture failed:', error)
            return ''
        }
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
