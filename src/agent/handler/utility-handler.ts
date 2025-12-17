import type {ActionHandler, ActionResult} from './index'
import {wait} from './wait'
import {waitForElement} from './chrome-api'

/**
 * Wait action handler - waits for a specified duration
 */
export class WaitHandler implements ActionHandler {
    readonly name = 'Wait'

    validate(action: Record<string, any>): true | string {
        if (!action.duration) {
            return 'Duration parameter is required for Wait action'
        }

        const duration = parseFloat(action.duration)
        if (isNaN(duration) || duration <= 0) {
            return 'Duration must be a positive number'
        }

        if (duration > 60) {
            return 'Duration cannot exceed 60 seconds'
        }

        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const duration = parseFloat(action.duration)
            const milliseconds = duration * 1000

            await wait(milliseconds)

            return {
                success: true,
                shouldFinish: false,
                message: `Waited ${duration} seconds`
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to wait: ${(error as Error).message}`
            }
        }
    }
}

/**
 * WaitForElement action handler - waits for an element to appear
 */
export class WaitForElementHandler implements ActionHandler {
    readonly name = 'WaitForElement'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for WaitForElement action'
        }

        const timeout = action.timeout || 5000
        if (typeof timeout !== 'number' || timeout <= 0) {
            return 'Timeout must be a positive number'
        }

        if (timeout > 30000) {
            return 'Timeout cannot exceed 30 seconds'
        }

        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector
            const timeout = action.timeout || 5000

            const elementFound = await waitForElement(tabId, selector, timeout)

            if (elementFound) {
                return {
                    success: true,
                    shouldFinish: false,
                    message: `Element found: ${selector}`,
                    data: {selector, found: true}
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: `Element not found after ${timeout}ms: ${selector}`,
                    data: {selector, found: false}
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to wait for element: ${(error as Error).message}`
            }
        }
    }
}
