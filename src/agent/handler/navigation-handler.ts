import type {ActionHandler, ActionResult} from './index'
import {navigateToUrl} from './chrome-api'

/**
 * Navigate action handler - navigates to a specified URL
 */
export class NavigateHandler implements ActionHandler {
    readonly name = 'Navigate'

    validate(action: Record<string, any>): true | string {
        if (!action.url) {
            return 'URL parameter is required for Navigate action'
        }
        // Basic URL validation
        try {
            new URL(action.url)
        } catch {
            // If not a valid URL, check if it's a valid domain or path
            if (!action.url.match(/^https?:\/\/.+/) && !action.url.match(/^[\w.-]+\.[\w.-]+/)) {
                return 'Invalid URL format'
            }
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            let url = action.url

            // Add https:// if no protocol is specified
            if (!url.match(/^https?:\/\//)) {
                url = 'https://' + url
            }

            await navigateToUrl(tabId, url)

            return {
                success: true,
                shouldFinish: false,
                message: `Navigated to ${url}`
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to navigate to ${action.url}: ${(error as Error).message}`
            }
        }
    }
}
