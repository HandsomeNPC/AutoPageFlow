/**
 * Chat-based Browser Agent for conversational web automation
 * Inspired by Open-AutoGLM's conversational interface
 */

import type {Message, ModelConfig} from './types'
import type {IClient} from './client/client'
import {type ChatStepResult, doAction} from './actions'
import {getAllTabsInfo, type TabInfo} from './handler/tab'

export class ChatBrowserAgent {
    private client: IClient | null = null
    private maxSteps: number = 50

    private stepCount = 0
    private isRunning = false
    private lastStepMessage: string = ''

    // 标签页信息 - 包含所有打开的标签页
    private tabInfo: TabInfo[] = []

    // 回调函数 - 可配置
    private onThinking: (thinking: string) => void = () => {
    }
    private onAction: (action: Record<string, any>) => void = () => {
    }
    private onStepComplete: (result: ChatStepResult) => void = () => {
    }
    private onTaskComplete: (message: string) => void = () => {
    }
    private onError: (error: Error) => void = () => {
    }

    /**
     * 执行用户的对话式任务
     */
    async runTask(task: string): Promise<string> {
        if (!this.client) {
            throw new Error('客户端未配置，请先调用 setClient() 或 configureModelClient() 方法')
        }

        if (this.isRunning) {
            throw new Error('Agent 正在运行中')
        }

        this.isRunning = true
        this.stepCount = 0
        this.lastStepMessage = ''

        try {
            // 执行第一步
            const result = await this.executeStep(task)

            if (result.finished) {
                return result.message || '任务已完成'
            }

            // 持续执行直到完成任务或达到最大步数
            while (this.stepCount < this.maxSteps && this.isRunning) {
                const stepResult = await this.executeStep()

                if (stepResult.finished) {
                    this.onTaskComplete(stepResult.message || '任务已完成')
                    return stepResult.message || '任务已完成'
                }
            }

            return '已达到最大步骤数限制'

        } catch (error) {
            this.onError(error as Error)
            throw error
        } finally {
            this.isRunning = false
        }
    }

    /**
     * 清空对话上下文
     */
    clearConversation(): void {
        this.stepCount = 0
        this.lastStepMessage = ''
        if (this.client) {
            this.client.clearConversation()
        }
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
            // 构建用户消息
            const userMessage = await this.buildUserMessage(userInput)

            // 调用AI模型并解构响应
            const {thinking, action, rawContent} = await this.client!.request(userMessage)

            // 触发思考过程
            this.onThinking(thinking)

            // 执行操作并获取结果
            const stepResult = await this.executeOperation(action)

            // 更新上一步消息
            this.lastStepMessage = stepResult.message

            this.onStepComplete(stepResult)
            return stepResult

        } catch (error) {
            const errorResult: ChatStepResult = {
                finished: false,
                message: `步骤执行失败: ${(error as Error).message}`
            }

            this.onError(error as Error)
            this.onStepComplete(errorResult)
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

        this.onAction({action})

        // doAction now returns ChatStepResult directly with its own error handling
        return await doAction(action)
    }

    /**
     * 构建用户消息
     */
    private async buildUserMessage(userInput?: string): Promise<Message> {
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

        return {
            role: 'user',
            content: messageContent
        }
    }

    // ==================== Configuration & Callbacks ====================

    /**
     * 设置客户端实例
     */
    setClient(client: IClient): void {
        this.client = client
    }

    /**
     * 配置模型客户端
     */
    configureModelClient(config: Partial<ModelConfig>): void {
        if (!this.client) {
            throw new Error('客户端未设置，请先调用 setClient() 方法')
        }
        this.client.updateConfig(config)
    }

    /**
     * 设置最大步骤数
     */
    setMaxSteps(maxSteps: number): void {
        this.maxSteps = maxSteps
    }

    /**
     * 设置思考回调
     */
    setOnThinking(callback: (thinking: string) => void): void {
        this.onThinking = callback
    }

    /**
     * 设置动作回调
     */
    setOnAction(callback: (action: Record<string, any>) => void): void {
        this.onAction = callback
    }

    /**
     * 设置步骤完成回调
     */
    setOnStepComplete(callback: (result: ChatStepResult) => void): void {
        this.onStepComplete = callback
    }

    /**
     * 设置任务完成回调
     */
    setOnTaskComplete(callback: (message: string) => void): void {
        this.onTaskComplete = callback
    }

    /**
     * 设置错误回调
     */
    setOnError(callback: (error: Error) => void): void {
        this.onError = callback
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
