/**
 * Chat-based Browser Agent for conversational web automation
 * Inspired by Open-AutoGLM's conversational interface
 */

import type {AgentConfig, Message, ModelConfig, StepResult} from './types'
import {buildSystemPrompt} from '../config/prompts'
import {ModelClient} from './model'
import {parseAction} from './actions'
import {ActionExecutor} from './action-executor'
import {type TabInfo} from './handler'
import {getActiveTab} from './handler/chrome-api'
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
    success: boolean
    finished: boolean
    thinking?: string
    action?: Record<string, any>
    message?: string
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

    // 失败计数器，用于检测无限循环
    private failureCount = 0
    private lastAction = ''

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

        this.actionExecutor = new ActionExecutor()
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
        this.failureCount = 0
        this.lastAction = ''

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
        this.failureCount = 0
        this.lastAction = ''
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
            // 获取当前页面信息和所有标签页信息
            let pageInfo: Record<string, any> = {}
            let tabsInfo: string = ''
            try {
                // 获取当前活跃标签页
                const currentTab = await getActiveTab()
                if (currentTab) {
                    pageInfo = {
                        title: currentTab.title || '未知',
                        url: currentTab.url || '未知',
                        id: currentTab.id
                    }
                }

                // 获取所有标签页信息（限制数量以避免token过多）
                this.tabInfo = await this.actionExecutor.getAllTabs()
                const maxTabs = 5 // 最多显示5个标签页
                const displayTabs = this.tabInfo.slice(0, maxTabs)
                tabsInfo = displayTabs.map(tab =>
                    `Tab ${tab.id}: ${tab.title || 'Untitled'} (${tab.url}) - Active: ${tab.active}`
                ).join('\n')

                if (this.tabInfo.length > maxTabs) {
                    tabsInfo += `\n... 还有 ${this.tabInfo.length - maxTabs} 个标签页`
                }
            } catch (error) {
                console.warn('Failed to get page/tab info:', error)
            }

            // 构建用户消息
            let messageContent = userInput || ''

            // 添加当前页面信息
            if (pageInfo.title) {
                messageContent += `\n\n当前页面信息：\n标题: ${pageInfo.title}\n网址: ${pageInfo.url || '未知'}\n标签页ID: ${pageInfo.id || '未知'}`
            }

            // 添加所有标签页信息
            if (tabsInfo) {
                messageContent += `\n\n当前打开的标签页：\n${tabsInfo}`
            }

            // 限制上下文长度，避免token过多
            const maxContextLength = 10 // 最多保留10轮对话
            if (this.context.length > maxContextLength) {
                // 保留系统消息和最近的消息
                const systemMessages = this.context.filter(msg => msg.role === 'system')
                const recentMessages = this.context.slice(-maxContextLength + 1)
                this.context = [...systemMessages, ...recentMessages]
            }

            // 检查是否有明确的任务完成信号
            const hasFinishSignal = this.context.some(msg =>
                msg.role === 'system' &&
                msg.content.includes('操作执行成功') &&
                (msg.content.includes('已成功打开') || msg.content.includes('已成功导航') || msg.content.includes('已完成'))
            )

            // 如果有成功信号且是重复的成功消息，自动完成任务
            if (hasFinishSignal && this.stepCount > 3) {
                const recentSystemMessages = this.context
                    .slice(-4)
                    .filter(msg => msg.role === 'system' && msg.content.includes('操作执行成功'))

                if (recentSystemMessages.length >= 2) {
                    return {
                        success: true,
                        finished: true,
                        message: '任务已完成，检测到重复的成功执行'
                    }
                }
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

            // 确保思考过程始终被触发，即使为空也要显示
            const thinkingContent = parsed.thinking || '正在分析当前页面并制定执行计划...'
            this.onThinking?.(thinkingContent)

            const stepResult: ChatStepResult = {
                success: true,
                finished: false,
                thinking: parsed.thinking,
                action: parsed.action,
                pageInfo
            }

            // 执行动作
            if (parsed.action) {
                this.onAction?.(parsed.action)

                try {
                    // 检测重复失败的动作
                    const actionStr = JSON.stringify(parsed.action)
                    if (actionStr === this.lastAction && !stepResult.success) {
                        this.failureCount++
                    } else {
                        this.failureCount = 0
                        this.lastAction = actionStr
                    }

                    // 如果同一个动作失败超过3次，停止执行
                    if (this.failureCount >= 3) {
                        stepResult.finished = true
                        stepResult.success = false
                        stepResult.message = `检测到重复失败的动作，已停止执行。动作: ${actionStr}`
                        return stepResult
                    }

                    const actionResult = await this.executeAction(parsed.action)
                    stepResult.success = actionResult.success
                    stepResult.message = actionResult.message

                    // 如果成功，重置失败计数
                    if (actionResult.success) {
                        this.failureCount = 0
                        this.lastAction = ''
                    }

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

            // 添加执行结果反馈到上下文，这样AI能知道操作是否成功
            if (parsed.action && stepResult.message) {
                const resultMessage = stepResult.success
                    ? `操作执行成功: ${stepResult.message}`
                    : `操作执行失败: ${stepResult.message}`

                this.context.push({
                    role: 'system',
                    content: resultMessage,
                    timestamp: Date.now()
                })
            }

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
        // 刷新标签页信息
        this.tabInfo = await this.actionExecutor.getAllTabs()
    }

    /**
     * 执行具体动作
     */
    private async executeAction(action: Record<string, any>): Promise<StepResult> {
        try {
            // 执行动作，传入标签页上下文
            const result = await this.actionExecutor.execute(action, {tabInfo: this.tabInfo})

            // 如果是标签页相关动作，刷新标签页信息
            if (action.action === 'Tab' && ['NewTab', 'CloseTab', 'SwitchTab'].includes(action.tabAction)) {
                this.tabInfo = await this.actionExecutor.getAllTabs()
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
