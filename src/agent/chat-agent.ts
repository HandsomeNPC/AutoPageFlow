/**
 * Chat-based Browser Agent for conversational web automation
 * Inspired by Open-AutoGLM's conversational interface
 */

import type {AgentConfig, Message, ModelConfig, StepResult} from './types'
import {ModelClient} from './model'
import {CDPActionHandler, getPageInfo} from './cdp'
import {finishAction, parseAction} from './actions'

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
    private actionHandler: CDPActionHandler
    private config: ChatAgentConfig

    private context: ChatMessage[] = []
    private stepCount = 0
    private isRunning = false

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

        this.actionHandler = new CDPActionHandler()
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

        return `今天是${formattedDate}，你是一个智能网页助手，可以帮助用户通过对话方式操作网页。

你必须严格按照以下格式输出：
💭{thinking}
<answer>{action}</answer>

其中：
- {thinking} 是对你为什么选择这个操作的简短推理说明
- {action} 是本次执行的具体操作指令，必须严格遵循下方定义的指令格式

可用的操作指令：
- do(action="Navigate", url="xxx") - 导航到指定网址
- do(action="Click", element="selector") - 点击指定元素
- do(action="Click", element="selector", text="xxx") - 点击包含特定文本的元素
- do(action="Type", text="xxx") - 在当前聚焦的输入框中输入文本
- do(action="Type", text="xxx", element="selector") - 在指定元素中输入文本
- do(action="Scroll", direction="down/up", amount="pixels") - 滚动页面
- do(action="Wait", duration="seconds") - 等待指定时间
- do(action="Back") - 浏览器后退
- do(action="Forward") - 浏览器前进
- do(action="Refresh") - 刷新页面
- do(action="GetText", element="selector") - 获取元素文本内容
- do(action="GetAttribute", element="selector", attribute="xxx") - 获取元素属性
- do(action="ExecuteScript", script="xxx") - 执行JavaScript代码
- finish(message="xxx") -完成任务并提供结果说明

执行规则：
1. 优先分析当前页面状态，理解用户意图
2. 选择最合适的操作序列来完成用户任务
3. 如果页面加载不完整，先等待加载完成
4. 如果找不到目标元素，可以尝试滚动页面查找
5. 操作要精准，避免误操作
6. 遇到登录、验证等情况，可以请求用户协助
7. 每次操作后都要分析结果，确定下一步行动
8. 任务完成后使用finish指令结束并总结结果

请根据用户的需求和当前页面状态，选择合适的操作来完成任务。`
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
            const response = await this.modelClient.chat(this.context)

            // 解析响应
            const parsed = this.parseResponse(response.content)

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
            }

            // 添加AI回复到上下文
            this.context.push({
                role: 'assistant',
                content: parsed.content || parsed.action ? `我将执行: ${JSON.stringify(parsed.action)}` : '正在处理...',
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
            result.action = parseAction(actionContent)
        }

        result.content = content

        return result
    }

    /**
     * 执行具体动作
     */
    private async executeAction(action: Record<string, any>): Promise<StepResult> {
        try {
            if (action.do) {
                return await this.actionHandler.execute(action)
            } else if (action.finish) {
                return finishAction(action.finish)
            } else {
                throw new Error(`Unknown action format: ${JSON.stringify(action)}`)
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
            const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
            if (!tab?.id) throw new Error('No active tab')

            await this.actionHandler.attachToTab(tab.id)
            return await this.actionHandler.captureScreenshot()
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
