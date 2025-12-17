import type {ActionHandler, ActionResult} from './index'
import {executeScript} from './chrome-api'

/**
 * GetHTML action handler - gets HTML content of elements
 */
export class GetHTMLHandler implements ActionHandler {
    readonly name = 'GetHTML'

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            if (selector) {
                // Get HTML of specific element
                const result = await executeScript(tabId, () => {
                    const selector = arguments[0]

                    const element = document.querySelector(selector)
                    if (!element) {
                        return {success: false, message: `Element not found: ${selector}`}
                    }

                    try {
                        const html = element.outerHTML
                        return {success: true, html}
                    } catch (error) {
                        return {success: false, message: `Failed to get HTML: ${error}`}
                    }
                }, selector)

                if (result.success) {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Retrieved HTML from ${selector}`,
                        data: {html: result.html, selector}
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            } else {
                // Get HTML of entire page
                const result = await executeScript(tabId, () => {
                    try {
                        const html = document.documentElement.outerHTML
                        return {success: true, html}
                    } catch (error) {
                        return {success: false, message: `Failed to get page HTML: ${error}`}
                    }
                })

                if (result.success) {
                    // Truncate if too long
                    const html = result.html
                    const truncated = html.length > 10000 ? html.substring(0, 10000) + '...' : html

                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Retrieved page HTML${html.length > 10000 ? ' (truncated)' : ''}`,
                        data: {html: truncated, fullLength: html.length}
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to get HTML: ${(error as Error).message}`
            }
        }
    }
}

/**
 * GetText action handler - gets text content of elements
 */
export class GetTextHandler implements ActionHandler {
    readonly name = 'GetText'

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            if (selector) {
                // Get text of specific element
                const result = await executeScript(tabId, () => {
                    const selector = arguments[0]

                    const element = document.querySelector(selector)
                    if (!element) {
                        return {success: false, message: `Element not found: ${selector}`}
                    }

                    try {
                        const text = element.textContent?.trim() || ''
                        return {success: true, text}
                    } catch (error) {
                        return {success: false, message: `Failed to get text: ${error}`}
                    }
                }, selector)

                if (result.success) {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Retrieved text from ${selector}`,
                        data: {text: result.text, selector}
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            } else {
                // Get all visible text from page
                const result = await executeScript(tabId, () => {
                    try {
                        // Get all visible text content (excluding script and style elements)
                        const textContent = document.body.innerText
                        return {success: true, text: textContent.trim()}
                    } catch (error) {
                        return {success: false, message: `Failed to get page text: ${error}`}
                    }
                })

                if (result.success) {
                    // Truncate if too long
                    const text = result.text
                    const truncated = text.length > 5000 ? text.substring(0, 5000) + '...' : text

                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Retrieved page text${text.length > 5000 ? ' (truncated)' : ''}`,
                        data: {text: truncated, fullLength: text.length}
                    }
                } else {
                    return {
                        success: false,
                        shouldFinish: false,
                        message: result.message
                    }
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to get text: ${(error as Error).message}`
            }
        }
    }
}

/**
 * GetAttribute action handler - gets attribute values of elements
 */
export class GetAttributeHandler implements ActionHandler {
    readonly name = 'GetAttribute'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for GetAttribute action'
        }
        if (!action.attribute) {
            return 'Attribute parameter is required for GetAttribute action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector
            const attribute = action.attribute

            const result = await executeScript(tabId, () => {
                const selector = arguments[0]
                const attribute = arguments[1]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                try {
                    const value = element.getAttribute(attribute)
                    return {success: true, value, found: value !== null}
                } catch (error) {
                    return {success: false, message: `Failed to get attribute: ${error}`}
                }
            }, selector, attribute)

            if (result.success) {
                if (result.found) {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Attribute "${attribute}" from ${selector}: ${result.value}`,
                        data: {attribute, value: result.value, selector}
                    }
                } else {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: `Attribute "${attribute}" not found on element: ${selector}`,
                        data: {attribute, value: null, selector, found: false}
                    }
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: result.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to get attribute: ${(error as Error).message}`
            }
        }
    }
}

/**
 * ExecuteScript action handler - executes custom JavaScript code
 */
export class ExecuteScriptHandler implements ActionHandler {
    readonly name = 'ExecuteScript'

    validate(action: Record<string, any>): true | string {
        if (!action.script) {
            return 'Script parameter is required for ExecuteScript action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const script = action.script

            // Execute the custom script
            const result = await executeScript(tabId, () => {
                const script = arguments[0]

                try {
                    // Execute the script in the page context
                    const func = new Function(script)
                    const scriptResult = func()

                    // Handle promises
                    if (scriptResult && typeof scriptResult.then === 'function') {
                        // Return a special marker for async scripts
                        return {
                            success: true,
                            async: true,
                            message: 'Script started (async execution)'
                        }
                    } else {
                        return {
                            success: true,
                            result: scriptResult,
                            message: 'Script executed successfully'
                        }
                    }
                } catch (error) {
                    return {success: false, message: `Script execution error: ${error}`}
                }
            }, script)

            if (result.success) {
                if (result.async) {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: result.message
                    }
                } else {
                    return {
                        success: true,
                        shouldFinish: false,
                        message: result.message,
                        data: {result: result.result}
                    }
                }
            } else {
                return {
                    success: false,
                    shouldFinish: false,
                    message: result.message
                }
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to execute script: ${(error as Error).message}`
            }
        }
    }
}
