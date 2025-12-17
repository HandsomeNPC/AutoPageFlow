import type {ActionHandler, ActionResult, TabInfo} from './index'
import {closeTab, createNewTab, getAllTabs, switchToTab} from './chrome-api'

/**
 * Tab action handler - manages tab operations
 */
export class TabHandler implements ActionHandler {
    readonly name = 'Tab'

    validate(action: Record<string, any>): true | string {
        const {action: tabAction} = action

        if (!tabAction) {
            return 'Tab action parameter is required'
        }

        const validActions = ['NewTab', 'CloseTab', 'SwitchTab', 'GetTabs']
        if (!validActions.includes(tabAction)) {
            return `Invalid tab action: ${tabAction}. Valid actions: ${validActions.join(', ')}`
        }

        if (tabAction === 'SwitchTab' || tabAction === 'CloseTab') {
            if (!action.tabId && tabAction !== 'CloseTab') {
                return 'tabId is required for SwitchTab action'
            }
        }

        return true
    }

    async execute(tabId: number, action: Record<string, any>, context?: {
        tabInfo?: TabInfo[]
    }): Promise<ActionResult> {
        try {
            const {action: tabAction, url, tabId: targetTabId} = action

            switch (tabAction) {
                case 'NewTab':
                    const newTabId = await createNewTab(url)
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Created new tab${url ? ` with URL ${url}` : ''}`,
                        data: {tabId: newTabId}
                    }

                case 'CloseTab':
                    const tabToClose = targetTabId || tabId
                    await closeTab(tabToClose)
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Closed tab ${tabToClose}`
                    }

                case 'SwitchTab':
                    if (!targetTabId) {
                        return {
                            success: false,
                            shouldFinish: false,
                            message: 'tabId is required for SwitchTab action'
                        }
                    }
                    await switchToTab(targetTabId)
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Switched to tab ${targetTabId}`
                    }

                case 'GetTabs':
                    let tabs: TabInfo[]

                    if (context?.tabInfo) {
                        tabs = context.tabInfo
                    } else {
                        tabs = await getAllTabs()
                    }

                    const tabList = tabs.map(tab =>
                        `Tab ${tab.id}: ${tab.title || 'Untitled'} (${tab.url}) - Active: ${tab.active}`
                    ).join('\n')

                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Found ${tabs.length} tabs:\n${tabList}`,
                        data: {tabs}
                    }

                default:
                    return {
                        success: false,
                        shouldFinish: false,
                        message: `Unknown tab action: ${tabAction}`
                    }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to execute tab action ${action.action}: ${(error as Error).message}`
            }
        }
    }
}
