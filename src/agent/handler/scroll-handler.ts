import type {ActionHandler, ActionResult} from './index'
import {createSelectorHelpers, executeScript} from './chrome-api'
import {wait} from './wait'

/**
 * Scroll action handler - scrolls the page or specific elements
 */
export class ScrollHandler implements ActionHandler {
    readonly name = 'Scroll'

    validate(action: Record<string, any>): true | string {
        if (action.element && action.selector) {
            return 'Cannot specify both element and selector'
        }
        if (!action.element && !action.selector && !action.direction) {
            return 'Must specify either element/selector for element scrolling or direction for page scrolling'
        }
        if (action.direction && !['up', 'down', 'left', 'right'].includes(action.direction)) {
            return 'Invalid direction. Must be: up, down, left, or right'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const {element, selector, direction, amount, deltaX, deltaY} = action

            if (element || selector) {
                // Scroll specific element
                const targetSelector = element || selector
                const scrollDeltaX = deltaX || 0
                const scrollDeltaY = deltaY || (amount || 300)

                // Inject helper functions
                await executeScript(tabId, createSelectorHelpers)

                const result = await executeScript(tabId, () => {
                    const selector = arguments[0]
                    const deltaX = arguments[1]
                    const deltaY = arguments[2]

                    const element = document.querySelector(selector)
                    if (!element) {
                        return {success: false, message: `Element not found: ${selector}`}
                    }

                    try {
                        // Scroll the element
                        element.scrollBy({
                            left: deltaX,
                            top: deltaY,
                            behavior: 'smooth'
                        })

                        return {success: true, message: `Scrolled element ${selector} by (${deltaX}, ${deltaY})`}
                    } catch (error) {
                        return {success: false, message: `Failed to scroll element: ${error}`}
                    }
                }, targetSelector, scrollDeltaX, scrollDeltaY)

                if (result.success) {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: result.message
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            } else if (direction) {
                // Scroll the page
                const scrollAmount = amount || 300

                const result = await executeScript(tabId, () => {
                    const direction = arguments[0]
                    const amount = arguments[1]

                    try {
                        let scrollOptions: ScrollToOptions = {
                            behavior: 'smooth'
                        }

                        switch (direction) {
                            case 'up':
                                window.scrollBy({
                                    top: -amount,
                                    behavior: 'smooth'
                                })
                                return {success: true, message: `Scrolled up by ${amount}px`}

                            case 'down':
                                window.scrollBy({
                                    top: amount,
                                    behavior: 'smooth'
                                })
                                return {success: true, message: `Scrolled down by ${amount}px`}

                            case 'left':
                                window.scrollBy({
                                    left: -amount,
                                    behavior: 'smooth'
                                })
                                return {success: true, message: `Scrolled left by ${amount}px`}

                            case 'right':
                                window.scrollBy({
                                    left: amount,
                                    behavior: 'smooth'
                                })
                                return {success: true, message: `Scrolled right by ${amount}px`}

                            default:
                                return {success: false, message: `Invalid direction: ${direction}`}
                        }
                    } catch (error) {
                        return {success: false, message: `Failed to scroll page: ${error}`}
                    }
                }, direction, scrollAmount)

                if (result.success) {
                    // Wait for scroll animation to complete
                    await wait(500)
                    return {
                        success: true,
                        shouldFinish: false,
                        message: result.message
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: 'Invalid scroll parameters'
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to scroll: ${(error as Error).message}`
            }
        }
    }
}
