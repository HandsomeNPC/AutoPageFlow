import type {ActionHandler, ActionResult} from './index'
import {createSelectorHelpers, executeScript} from './chrome-api'
import {wait} from './wait'

/**
 * Click action handler - clicks on elements
 */
export class ClickHandler implements ActionHandler {
    readonly name = 'Click'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for Click action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector
            const text = action.text

            // Inject helper functions
            await executeScript(tabId, createSelectorHelpers)

            // Click the element
            const clicked = await executeScript(tabId, () => {
                const selector = arguments[0]
                const text = arguments[1]

                const element = window.AutoPageFlow.findElement(selector, text)
                if (!element) {
                    return {
                        success: false,
                        message: `Element not found: ${selector}${text ? ` with text: ${text}` : ''}`
                    }
                }

                // Scroll element into view
                window.AutoPageFlow.scrollIntoView(element)

                // Wait for scroll to complete
                return new Promise((resolve) => {
                    setTimeout(() => {
                        try {
                            // Trigger click event
                            element.click()

                            // Also try to trigger mouse events for more reliable clicking
                            const event = new MouseEvent('click', {
                                view: window,
                                bubbles: true,
                                cancelable: true
                            })
                            element.dispatchEvent(event)

                            resolve({success: true, message: `Clicked element: ${selector}`})
                        } catch (error) {
                            resolve({success: false, message: `Failed to click element: ${error}`})
                        }
                    }, 500)
                })
            }, selector, text)

            if (clicked.success) {
                // Wait a moment for any navigation or state change
                await wait(300)
                return {
                    success: true,
                    shouldFinish: false,
                    message: clicked.message
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: clicked.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to click element: ${(error as Error).message}`
            }
        }
    }
}

/**
 * Hover action handler - hovers over elements
 */
export class HoverHandler implements ActionHandler {
    readonly name = 'Hover'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for Hover action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            // Inject helper functions
            await executeScript(tabId, createSelectorHelpers)

            // Hover over the element
            const hovered = await executeScript(tabId, () => {
                const selector = arguments[0]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                // Scroll element into view
                window.AutoPageFlow.scrollIntoView(element)

                // Wait for scroll to complete
                return new Promise((resolve) => {
                    setTimeout(() => {
                        try {
                            // Trigger hover event
                            const mouseenterEvent = new MouseEvent('mouseenter', {
                                view: window,
                                bubbles: true,
                                cancelable: true
                            })
                            const mouseoverEvent = new MouseEvent('mouseover', {
                                view: window,
                                bubbles: true,
                                cancelable: true
                            })

                            element.dispatchEvent(mouseenterEvent)
                            element.dispatchEvent(mouseoverEvent)

                            resolve({success: true, message: `Hovered over element: ${selector}`})
                        } catch (error) {
                            resolve({success: false, message: `Failed to hover over element: ${error}`})
                        }
                    }, 500)
                })
            }, selector)

            if (hovered.success) {
                return {
                    success: true,
                    shouldFinish: false,
                    message: hovered.message
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: hovered.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to hover over element: ${(error as Error).message}`
            }
        }
    }
}

/**
 * DoubleClick action handler - double-clicks on elements
 */
export class DoubleClickHandler implements ActionHandler {
    readonly name = 'DoubleClick'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for DoubleClick action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            // Inject helper functions
            await executeScript(tabId, createSelectorHelpers)

            // Double click the element
            const clicked = await executeScript(tabId, () => {
                const selector = arguments[0]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                // Scroll element into view
                window.AutoPageFlow.scrollIntoView(element)

                // Wait for scroll to complete
                return new Promise((resolve) => {
                    setTimeout(() => {
                        try {
                            // Trigger double click event
                            element.click()
                            element.click()

                            const dblclickEvent = new MouseEvent('dblclick', {
                                view: window,
                                bubbles: true,
                                cancelable: true
                            })
                            element.dispatchEvent(dblclickEvent)

                            resolve({success: true, message: `Double-clicked element: ${selector}`})
                        } catch (error) {
                            resolve({success: false, message: `Failed to double-click element: ${error}`})
                        }
                    }, 500)
                })
            }, selector)

            if (clicked.success) {
                return {
                    success: true,
                    shouldFinish: false,
                    message: clicked.message
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: clicked.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to double-click element: ${(error as Error).message}`
            }
        }
    }
}

/**
 * RightClick action handler - right-clicks on elements
 */
export class RightClickHandler implements ActionHandler {
    readonly name = 'RightClick'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for RightClick action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            // Inject helper functions
            await executeScript(tabId, createSelectorHelpers)

            // Right click the element
            const clicked = await executeScript(tabId, () => {
                const selector = arguments[0]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                // Scroll element into view
                window.AutoPageFlow.scrollIntoView(element)

                // Wait for scroll to complete
                return new Promise((resolve) => {
                    setTimeout(() => {
                        try {
                            // Prevent default context menu and trigger right-click event
                            element.addEventListener('contextmenu', (e) => e.preventDefault(), {once: true})

                            const contextmenuEvent = new MouseEvent('contextmenu', {
                                view: window,
                                bubbles: true,
                                cancelable: true,
                                button: 2
                            })
                            element.dispatchEvent(contextmenuEvent)

                            resolve({success: true, message: `Right-clicked element: ${selector}`})
                        } catch (error) {
                            resolve({success: false, message: `Failed to right-click element: ${error}`})
                        }
                    }, 500)
                })
            }, selector)

            if (clicked.success) {
                return {
                    success: true,
                    shouldFinish: false,
                    message: clicked.message
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: clicked.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to right-click element: ${(error as Error).message}`
            }
        }
    }
}
