/**
 * Action Executor - Refactored to use utility functions instead of classes
 * Works with the strategy pattern handlers
 */

import type {ActionResult} from './types'
import {failureResult, finishResult} from './actions'
import * as CDP from './cdp'
import {handlerRegistry, type TabInfo} from './handler'

/**
 * New Action Executor that uses utility functions and tab information
 */
export class ActionExecutor {
    private currentTabId: number | null = null
    private confirmationCallback: (message: string) => Promise<boolean>
    private takeoverCallback: (message: string) => Promise<void>

    constructor(
        confirmationCallback?: (message: string) => Promise<boolean>,
        takeoverCallback?: (message: string) => Promise<void>
    ) {
        this.confirmationCallback = confirmationCallback || this.defaultConfirmation
        this.takeoverCallback = takeoverCallback || this.defaultTakeover
    }

    /**
     * Set the current working tab
     */
    async setCurrentTab(tabId: number): Promise<void> {
        this.currentTabId = tabId
        await CDP.attachDebugger(tabId)
    }

    /**
     * Get current working tab ID
     */
    getCurrentTabId(): number {
        if (!this.currentTabId) {
            throw new Error('No current tab set. Call setCurrentTab() first.')
        }
        return this.currentTabId
    }

    /**
     * Execute an action using the strategy pattern handlers
     */
    async execute(action: Record<string, any>, context?: { tabInfo?: TabInfo[] }): Promise<ActionResult> {
        const actionType = action._metadata

        if (actionType === 'finish') {
            return finishResult(action.message || 'Task completed')
        }

        if (actionType !== 'do') {
            return failureResult(`Unknown action type: ${actionType}`)
        }

        // Ensure we have a current tab
        if (!this.currentTabId) {
            this.currentTabId = await CDP.getActiveTabId()
            await CDP.attachDebugger(this.currentTabId)
        }

        const actionName = action.action
        const handler = handlerRegistry.get(actionName)

        if (!handler) {
            const availableActions = handlerRegistry.getNames().join(', ')
            return failureResult(`Unknown action: ${actionName}. Available actions: ${availableActions}`)
        }

        try {
            // Validate parameters if handler provides validation
            if (handler.validate) {
                const validation = handler.validate(action)
                if (validation !== true) {
                    return failureResult(`Invalid parameters for ${actionName}: ${validation}`)
                }
            }

            // Execute action with current tab ID and context
            return await handler.execute(this.currentTabId, action, context)

        } catch (error) {
            console.error(`Error executing ${actionName}:`, error)
            return failureResult(`Failed to execute ${actionName}: ${(error as Error).message}`)
        }
    }

    /**
     * Capture screenshot from current tab
     */
    async captureScreenshot(format: 'png' | 'jpeg' = 'png', quality?: number): Promise<string> {
        const tabId = this.getCurrentTabId()
        return await CDP.captureScreenshot(tabId, format, quality)
    }

    /**
     * Get all tabs information
     */
    async getAllTabs(): Promise<TabInfo[]> {
        return await CDP.getAllTabs()
    }

    /**
     * Switch to a different tab
     */
    async switchToTab(tabId: number): Promise<void> {
        await this.setCurrentTab(tabId)
        await CDP.switchToTab(tabId)
    }

    /**
     * Close current tab
     */
    async closeCurrentTab(): Promise<void> {
        if (this.currentTabId) {
            await CDP.closeTab(this.currentTabId)
            this.currentTabId = null
        }
    }

    /**
     * Create new tab and optionally switch to it
     */
    async createNewTab(url?: string, switchToNew = true): Promise<number> {
        const newTabId = await CDP.createNewTab(url)
        if (switchToNew) {
            await this.setCurrentTab(newTabId)
            await CDP.switchToTab(newTabId)
        }
        return newTabId
    }

    /**
     * Default confirmation callback
     */
    private async defaultConfirmation(message: string): Promise<boolean> {
        console.log('Confirmation requested:', message)
        return true // Auto-accept for now
    }

    /**
     * Default takeover callback
     */
    private async defaultTakeover(message: string): Promise<void> {
        console.log('Takeover requested:', message)
    }

    /**
     * Cleanup resources
     */
    async cleanup(): Promise<void> {
        if (this.currentTabId) {
            await CDP.detachDebugger(this.currentTabId)
            this.currentTabId = null
        }
    }
}