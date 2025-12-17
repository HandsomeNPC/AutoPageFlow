/**
 * Tab Management Handler
 * Handles actions related to browser tab management
 */

import type {ActionResult} from '../types'
import {BaseActionHandler, type TabInfo} from './base-handler'
import * as CDP from '../cdp'

export class TabHandler extends BaseActionHandler {
    readonly name = 'Tab'
    readonly description = 'Manages browser tabs'

    async execute(tabId: number, params: Record<string, any>, context?: {
        tabInfo?: TabInfo[]
    }): Promise<ActionResult> {
        const action = params.action

        switch (action) {
            case 'NewTab':
                return await this.createNewTab(params.url)
            case 'CloseTab':
                return await this.closeTab(params.tabId)
            case 'SwitchTab':
                return await this.switchTab(params.tabId)
            case 'GetTabs':
                return await this.getAllTabs()
            default:
                return this.failure(`Unknown tab action: ${action}`)
        }
    }

    private async createNewTab(url?: string): Promise<ActionResult> {
        try {
            const newTabId = await CDP.createNewTab(url)
            return this.success(`Created new tab with ID: ${newTabId}`)
        } catch (error) {
            return this.failure(`Failed to create new tab: ${error}`)
        }
    }

    private async closeTab(targetTabId?: number): Promise<ActionResult> {
        try {
            const tabIdToClose = targetTabId || await CDP.getActiveTabId()
            await CDP.closeTab(tabIdToClose)
            return this.success(`Closed tab with ID: ${tabIdToClose}`)
        } catch (error) {
            return this.failure(`Failed to close tab: ${error}`)
        }
    }

    private async switchTab(targetTabId: number): Promise<ActionResult> {
        try {
            await CDP.switchToTab(targetTabId)
            return this.success(`Switched to tab with ID: ${targetTabId}`)
        } catch (error) {
            return this.failure(`Failed to switch to tab: ${error}`)
        }
    }

    private async getAllTabs(): Promise<ActionResult> {
        try {
            const allTabs = await CDP.getAllTabs()

            return {
                success: true,
                finished: false,
                message: `Found ${allTabs.length} tabs`,
                data: {tabs: allTabs}
            }
        } catch (error) {
            return this.failure(`Failed to get tabs: ${error}`)
        }
    }

    validate(params: Record<string, any>): boolean | string {
        const action = params.action

        switch (action) {
            case 'NewTab':
                return true // URL is optional
            case 'CloseTab':
                return true // tabId is optional (will use current tab)
            case 'SwitchTab':
                if (!params.tabId || typeof params.tabId !== 'number') {
                    return 'SwitchTab requires a valid tabId parameter'
                }
                return true
            case 'GetTabs':
                return true
            default:
                return `Unknown tab action: ${action}`
        }
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['NewTab', 'CloseTab', 'SwitchTab', 'GetTabs'],
                    description: 'The tab action to perform'
                },
                url: {
                    type: 'string',
                    description: 'URL for new tab (only for NewTab action)'
                },
                tabId: {
                    type: 'number',
                    description: 'ID of the target tab (for SwitchTab action)'
                }
            },
            required: ['action']
        }
    }
}
