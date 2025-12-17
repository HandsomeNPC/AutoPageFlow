/**
 * Control Handler
 * Handles control flow actions like wait, screenshot, tab management
 */

import {BaseActionHandler} from './base-handler'
import type {ActionResult} from '../types'
import type {CDPExecutor} from '../cdp'

export class WaitHandler extends BaseActionHandler {
    readonly name = 'Wait'
    readonly description = 'Wait for a specified duration'

    validate(params: Record<string, any>): boolean | string {
        if (!params.duration) {
            return 'Duration parameter is required'
        }
        if (typeof params.duration === 'string') {
            // Parse duration like "2 seconds", "1000ms", etc.
            const match = params.duration.match(/(\d+)\s*(seconds?|secs?|s|milliseconds?|ms)?/i)
            if (!match) {
                return 'Invalid duration format. Use format like "2 seconds" or "1000ms"'
            }
        } else if (typeof params.duration !== 'number') {
            return 'Duration must be a number or string'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['duration'],
            properties: {
                duration: {
                    oneOf: [
                        {type: 'number', description: 'Duration in milliseconds'},
                        {type: 'string', description: 'Duration like "2 seconds" or "1000ms"'}
                    ]
                }
            }
        }
    }

    private parseDuration(duration: string | number): number {
        if (typeof duration === 'number') {
            return duration
        }

        const match = duration.match(/(\d+)\s*(seconds?|secs?|s|milliseconds?|ms)?/i)
        if (!match) {
            return 1000 // Default 1 second
        }

        const value = parseInt(match[1], 10)
        const unit = match[2]?.toLowerCase()

        if (unit?.includes('second') || unit === 's') {
            return value * 1000
        } else {
            // Default to milliseconds
            return value
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {duration} = params
            const milliseconds = this.parseDuration(duration)

            await new Promise(resolve => setTimeout(resolve, milliseconds))
            return this.success(`Waited for ${milliseconds}ms`)
        } catch (error: any) {
            return this.failure(`Failed to wait: ${error.message}`)
        }
    }
}

export class WaitForElementHandler extends BaseActionHandler {
    readonly name = 'WaitForElement'
    readonly description = 'Wait for an element to appear on the page'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        if (params.timeout && typeof params.timeout !== 'number') {
            return 'Timeout must be a number in milliseconds'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['element'],
            properties: {
                element: {
                    type: 'string',
                    description: 'CSS selector of the element to wait for'
                },
                selector: {
                    type: 'string',
                    description: 'Alternative CSS selector (deprecated, use element)'
                },
                timeout: {
                    type: 'number',
                    description: 'Maximum time to wait in milliseconds (default: 10000)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            const timeout = params.timeout || 10000

            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.waitForElement(selector, timeout)
            return this.success(`Element appeared: ${selector}`)
        } catch (error: any) {
            return this.failure(`Timeout waiting for element: ${error.message}`)
        }
    }
}

export class WaitForNavigationHandler extends BaseActionHandler {
    readonly name = 'WaitForNavigation'
    readonly description = 'Wait for page navigation to complete'

    validate(params: Record<string, any>): boolean | string {
        if (params.timeout && typeof params.timeout !== 'number') {
            return 'Timeout must be a number in milliseconds'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                timeout: {
                    type: 'number',
                    description: 'Maximum time to wait in milliseconds (default: 30000)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const timeout = params.timeout || 30000

            // Wait for page to be ready
            const startTime = Date.now()
            while (Date.now() - startTime < timeout) {
                const readyState = await cdp.evaluate('document.readyState')
                if (readyState === 'complete') {
                    return this.success('Navigation completed')
                }
                await new Promise(resolve => setTimeout(resolve, 100))
            }

            return this.failure('Navigation timeout')
        } catch (error: any) {
            return this.failure(`Failed to wait for navigation: ${error.message}`)
        }
    }
}

export class ScreenshotHandler extends BaseActionHandler {
    readonly name = 'Screenshot'
    readonly description = 'Take a screenshot of the current page'

    validate(params: Record<string, any>): boolean | string {
        if (params.format && !['png', 'jpeg'].includes(params.format)) {
            return 'Format must be either "png" or "jpeg"'
        }
        if (params.quality && (typeof params.quality !== 'number' || params.quality < 1 || params.quality > 100)) {
            return 'Quality must be a number between 1 and 100'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                format: {
                    type: 'string',
                    enum: ['png', 'jpeg'],
                    description: 'Image format (default: png)'
                },
                quality: {
                    type: 'number',
                    minimum: 1,
                    maximum: 100,
                    description: 'Image quality for JPEG format (1-100)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const format = params.format || 'png'
            const quality = params.quality

            const screenshot = await cdp.captureScreenshot(format, quality)

            return {
                success: true,
                finished: false,
                message: `Screenshot captured as ${format}`,
                data: {
                    screenshot,
                    format,
                    size: screenshot.length
                }
            }
        } catch (error: any) {
            return this.failure(`Failed to capture screenshot: ${error.message}`)
        }
    }
}

export class SwitchTabHandler extends BaseActionHandler {
    readonly name = 'SwitchTab'
    readonly description = 'Switch to a different browser tab'

    validate(params: Record<string, any>): boolean | string {
        if (!params.tabId && !params.index && !params.title) {
            return 'One of tabId, index, or title parameter is required'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                tabId: {
                    type: 'number',
                    description: 'Tab ID to switch to'
                },
                index: {
                    type: 'number',
                    description: 'Tab index to switch to (0-based)'
                },
                title: {
                    type: 'string',
                    description: 'Tab title to search for and switch to'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {tabId, index, title} = params

            let targetTabId = tabId

            if (index !== undefined) {
                // Switch by index
                const tabs = await chrome.tabs.query({})
                const tab = tabs[index]
                if (!tab?.id) {
                    return this.failure(`Tab not found at index ${index}`)
                }
                targetTabId = tab.id
            } else if (title) {
                // Switch by title
                const tabs = await chrome.tabs.query({})
                const tab = tabs.find(t => t.title?.includes(title))
                if (!tab?.id) {
                    return this.failure(`Tab with title "${title}" not found`)
                }
                targetTabId = tab.id
            }

            if (!targetTabId) {
                return this.failure('No valid tab identifier provided')
            }

            await chrome.tabs.update(targetTabId, {active: true})
            await cdp.attach(targetTabId)

            return this.success(`Switched to tab: ${targetTabId}`)
        } catch (error: any) {
            return this.failure(`Failed to switch tab: ${error.message}`)
        }
    }
}

export class CloseTabHandler extends BaseActionHandler {
    readonly name = 'CloseTab'
    readonly description = 'Close the current or specified browser tab'

    validate(params: Record<string, any>): boolean | string {
        return true // No required parameters
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                tabId: {
                    type: 'number',
                    description: 'Tab ID to close (closes current tab if not provided)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {tabId} = params

            if (tabId) {
                await chrome.tabs.remove(tabId)
                return this.success(`Closed tab: ${tabId}`)
            } else {
                // Close current tab
                const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
                if (!tab?.id) {
                    return this.failure('No active tab found')
                }

                await chrome.tabs.remove(tab.id)
                return this.success(`Closed current tab: ${tab.id}`)
            }
        } catch (error: any) {
            return this.failure(`Failed to close tab: ${error.message}`)
        }
    }
}
