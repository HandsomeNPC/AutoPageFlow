/**
 * Action Executor - Refactored to use handler system
 * Works with the strategy pattern handlers
 */

import type {ActionResult} from './types'
import {failureResult, finishResult} from './actions'
import {handlerRegistry, type TabInfo} from './handler'
import {
    closeTab as removeTab,
    createNewTab as createTab,
    getActiveTab,
    getAllTabs as fetchAllTabs,
    switchToTab
} from './handler/chrome-api'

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

        // Determine target tab ID
        let targetTabId = action.tabId
        if (!targetTabId) {
            // If no tabId specified, use current tab or get active tab
            if (!this.currentTabId) {
                const activeTab = await getActiveTab()
                if (activeTab) {
                    this.currentTabId = activeTab.id
                    targetTabId = activeTab.id
                } else {
                    return failureResult('No active tab found and no tabId specified')
                }
            } else {
                targetTabId = this.currentTabId
            }
        }

        // Update current tab if different
        if (targetTabId !== this.currentTabId) {
            this.currentTabId = targetTabId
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

            // Execute action with target tab ID and context
            return await handler.execute(targetTabId, action, context)

        } catch (error) {
            console.error(`Error executing ${actionName}:`, error)
            return failureResult(`Failed to execute ${actionName}: ${(error as Error).message}`)
        }
    }

    /**
     * Get all tabs information
     */
    async getAllTabs(): Promise<TabInfo[]> {
        return await fetchAllTabs()
    }

    /**
     * Switch to a different tab
     */
    async switchToTab(tabId: number): Promise<void> {
        await this.setCurrentTab(tabId)
        await switchToTab(tabId)
    }

    /**
     * Close current tab
     */
    async closeCurrentTab(): Promise<void> {
        if (this.currentTabId) {
            await removeTab(this.currentTabId)
            this.currentTabId = null
        }
    }

    /**
     * Create new tab and optionally switch to it
     */
    async createNewTab(url?: string, switchToNew = true): Promise<number> {
        const newTabId = await createTab(url)
        if (switchToNew) {
            await this.setCurrentTab(newTabId)
            await switchToTab(newTabId)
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
        this.currentTabId = null
    }
}
