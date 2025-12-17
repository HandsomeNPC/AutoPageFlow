/**
 * Navigation Handler
 * Handles navigation-related browser actions
 */

import {BaseActionHandler} from './base-handler'
import type {ActionResult} from '../types'
import * as CDP from '../cdp'

export class NavigateHandler extends BaseActionHandler {
    readonly name = 'Navigate'
    readonly description = 'Navigate to a specific URL'

    validate(params: Record<string, any>): boolean | string {
        if (!params.url) {
            return 'URL parameter is required'
        }
        if (typeof params.url !== 'string') {
            return 'URL must be a string'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['url'],
            properties: {
                url: {
                    type: 'string',
                    description: 'The URL to navigate to'
                }
            }
        }
    }

    async execute(tabId: number, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {url} = params
            await CDP.navigateTo(tabId, url)
            return this.success(`Navigated to ${url}`)
        } catch (error: any) {
            return this.failure(`Failed to navigate to ${params.url}: ${error.message}`)
        }
    }
}

export class BackHandler extends BaseActionHandler {
    readonly name = 'Back'
    readonly description = 'Navigate back in browser history'

    async execute(tabId: number, params: Record<string, any>): Promise<ActionResult> {
        try {
            await CDP.evaluateScript(tabId, 'window.history.back()')
            return this.success('Navigated back')
        } catch (error: any) {
            return this.failure(`Failed to navigate back: ${error.message}`)
        }
    }
}

export class ForwardHandler extends BaseActionHandler {
    readonly name = 'Forward'
    readonly description = 'Navigate forward in browser history'

    async execute(tabId: number, params: Record<string, any>): Promise<ActionResult> {
        try {
            await CDP.evaluateScript(tabId, 'window.history.forward()')
            return this.success('Navigated forward')
        } catch (error: any) {
            return this.failure(`Failed to navigate forward: ${error.message}`)
        }
    }
}

export class RefreshHandler extends BaseActionHandler {
    readonly name = 'Refresh'
    readonly description = 'Refresh the current page'

    async execute(tabId: number, params: Record<string, any>): Promise<ActionResult> {
        try {
            await CDP.reloadPage(tabId)
            return this.success('Page refreshed')
        } catch (error: any) {
            return this.failure(`Failed to refresh page: ${error.message}`)
        }
    }
}

