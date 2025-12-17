/**
 * Main Browser Agent class for orchestrating browser automation
 */

import type {AgentConfig, Message, ModelConfig, StepResult} from './types'
import {MessageBuilder, ModelClient} from './model'
import {finishAction, parseAction} from './actions'
import {ActionExecutor} from './action-executor'
import {getAllTabs} from './handler/chrome-api'
// Import handlers to register them
import './handler/handler-registry'
// import {prompts} from '../config/prompts' // Not used in current chat mode

const defaultAgentConfig: AgentConfig = {
    maxSteps: 50,
    verbose: true,
    systemPrompt: 'Classic mode not currently used' // Placeholder - classic agent not active
}

export interface AgentCallbacks {
    onStepStart?: (step: number) => void
    onThinking?: (thinking: string) => void
    onAction?: (action: Record<string, any>) => void
    onStepComplete?: (result: StepResult) => void
    onTaskComplete?: (message: string) => void
    onError?: (error: Error) => void
    confirmSensitive?: (message: string) => Promise<boolean>
    onTakeover?: (message: string) => Promise<void>
}

export class BrowserAgent {
    private modelClient: ModelClient
    private actionExecutor: ActionExecutor
    private agentConfig: AgentConfig

    private context: Message[] = []
    private stepCount = 0
    private isRunning = false
    private callbacks: AgentCallbacks = {}

    constructor(
        modelConfig: Partial<ModelConfig> = {},
        agentConfig: Partial<AgentConfig> = {},
        callbacks: AgentCallbacks = {}
    ) {
        this.modelClient = new ModelClient(modelConfig)
        this.agentConfig = {...defaultAgentConfig, ...agentConfig}
        this.callbacks = callbacks

        this.actionExecutor = new ActionExecutor(
            callbacks.confirmSensitive,
            callbacks.onTakeover
        )
    }

    /**
     * Run the agent to complete a task
     */
    async run(task: string): Promise<string> {
        this.context = []
        this.stepCount = 0
        this.isRunning = true

        try {
            // First step with user prompt
            let result = await this.executeStep(task, true)

            if (result.finished) {
                this.callbacks.onTaskComplete?.(result.message || 'Task completed')
                return result.message || 'Task completed'
            }

            // Continue until finished or max steps reached
            while (this.isRunning && this.stepCount < this.agentConfig.maxSteps) {
                result = await this.executeStep()

                if (result.finished) {
                    this.callbacks.onTaskComplete?.(result.message || 'Task completed')
                    return result.message || 'Task completed'
                }
            }

            const message = this.isRunning ? 'Max steps reached' : 'Task stopped by user'
            this.callbacks.onTaskComplete?.(message)
            return message
        } catch (error: any) {
            this.callbacks.onError?.(error)
            throw error
        } finally {
            this.isRunning = false
        }
    }

    /**
     * Execute a single step
     */
    async step(task?: string): Promise<StepResult> {
        const isFirst = this.context.length === 0

        if (isFirst && !task) {
            throw new Error('Task is required for the first step')
        }

        return this.executeStep(task, isFirst)
    }

    /**
     * Stop the running agent
     */
    stop(): void {
        this.isRunning = false
    }

    /**
     * Reset the agent state
     */
    reset(): void {
        this.context = []
        this.stepCount = 0
        this.isRunning = false
    }

    /**
     * Execute a single step of the agent loop
     */
    private async executeStep(userPrompt?: string, isFirst = false): Promise<StepResult> {
        this.stepCount++
        this.callbacks.onStepStart?.(this.stepCount)

        // Get current page state
        const tabs = await getAllTabs()
        const currentTab = activeTab || tabs[0]
        if (!currentTab) throw new Error('No active tab found')

        // Build messages
        if (isFirst) {
            this.context.push(
                MessageBuilder.createSystemMessage(this.agentConfig.systemPrompt)
            )

            const pageInfoStr = MessageBuilder.buildPageInfo(
                currentTab.url || '',
                currentTab.title || '',
                '' // HTML content removed as we're using queryTabs
            )
            const textContent = `${userPrompt}\n\n** Page Info **\n${pageInfoStr}`

            this.context.push(MessageBuilder.createUserMessage(textContent))
        } else {
            const pageInfoStr = MessageBuilder.buildPageInfo(
                currentTab.url || '',
                currentTab.title || '',
                '' // HTML content removed as we're using queryTabs
            )
            const textContent = `** Page Info **\n${pageInfoStr}`

            this.context.push(MessageBuilder.createUserMessage(textContent))
        }

        // Get model response
        let response
        try {
            response = await this.modelClient.request(this.context)
            this.callbacks.onThinking?.(response.thinking)
        } catch (error: any) {
            this.callbacks.onError?.(error)
            return {
                success: false,
                finished: true,
                action: null,
                thinking: '',
                message: `Model error: ${error.message}`
            }
        }

        // Parse action from response
        let action: Record<string, any>
        try {
            action = parseAction(response.action)
        } catch (error) {
            // If parsing fails, treat as finish with the raw content
            action = finishAction(response.action)
        }

        this.callbacks.onAction?.(action)

        if (this.agentConfig.verbose) {
            console.log('Step', this.stepCount)
            console.log('Thinking:', response.thinking)
            console.log('Action:', JSON.stringify(action, null, 2))
        }

        // Execute action
        let result
        try {
            result = await this.actionExecutor.execute(action, {tabInfo: tabs})
        } catch (error: any) {
            result = await this.actionExecutor.execute(finishAction(error.message))
        }

        // Add assistant response to context
        this.context.push(
            MessageBuilder.createAssistantMessage(
                `<think>${response.thinking}</think><answer>${response.action}</answer>`
            )
        )

        // Check if finished
        const finished = action._metadata === 'finish' || result.shouldFinish

        const stepResult: StepResult = {
            success: result.success,
            finished,
            action,
            thinking: response.thinking,
            message: result.message || action.message
        }

        this.callbacks.onStepComplete?.(stepResult)

        return stepResult
    }

    /**
     * Update model configuration
     */
    updateModelConfig(config: Partial<ModelConfig>): void {
        this.modelClient.updateConfig(config)
    }

    /**
     * Get current context
     */
    getContext(): Message[] {
        return [...this.context]
    }

    /**
     * Get step count
     */
    getStepCount(): number {
        return this.stepCount
    }

    /**
     * Check if agent is running
     */
    getIsRunning(): boolean {
        return this.isRunning
    }
}

// Export all agent modules
export * from './types'
export * from './model'
export * from './actions'
export * from './cdp'
