import type {ActionHandler, ActionResult} from './index'
import {goBack, goForward, reloadTab} from './chrome-api'

/**
 * Back action handler - goes back in browser history
 */
export class BackHandler implements ActionHandler {
    readonly name = 'Back'

    async execute(tabId: number): Promise<ActionResult> {
        try {
            await goBack(tabId)
            return {
                success: true,
                shouldFinish: false,
                message: 'Navigated back'
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to go back: ${(error as Error).message}`
            }
        }
    }
}

/**
 * Forward action handler - goes forward in browser history
 */
export class ForwardHandler implements ActionHandler {
    readonly name = 'Forward'

    async execute(tabId: number): Promise<ActionResult> {
        try {
            await goForward(tabId)
            return {
                success: true,
                shouldFinish: false,
                message: 'Navigated forward'
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to go forward: ${(error as Error).message}`
            }
        }
    }
}

/**
 * Refresh action handler - reloads the current page
 */
export class RefreshHandler implements ActionHandler {
    readonly name = 'Refresh'

    async execute(tabId: number): Promise<ActionResult> {
        try {
            await reloadTab(tabId)
            return {
                success: true,
                shouldFinish: false,
                message: 'Page refreshed'
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to refresh page: ${(error as Error).message}`
            }
        }
    }
}
