/**
 * Data Handler
 * Handles data extraction and script execution actions
 */

import {BaseActionHandler} from './base-handler'
import type {ActionResult} from '../types'
import type {CDPExecutor} from '../cdp'

export class GetHTMLHandler extends BaseActionHandler {
    readonly name = 'GetHTML'
    readonly description = 'Get HTML content of an element or the whole page'

    validate(params: Record<string, any>): boolean | string {
        return true // No required parameters
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            properties: {
                element: {
                    type: 'string',
                    description: 'CSS selector of the element (optional, gets page HTML if not provided)'
                },
                selector: {
                    type: 'string',
                    description: 'Alternative CSS selector (deprecated, use element)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            let html: string

            if (selector) {
                html = await cdp.getHTML(selector)
            } else {
                html = await cdp.getHTML()
            }

            return {
                success: true,
                finished: false,
                message: `Retrieved HTML content`,
                data: {
                    html,
                    selector: selector || 'page'
                }
            }
        } catch (error: any) {
            return this.failure(`Failed to get HTML: ${error.message}`)
        }
    }
}

export class GetTextHandler extends BaseActionHandler {
    readonly name = 'GetText'
    readonly description = 'Get text content of an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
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
                    description: 'CSS selector of the element'
                },
                selector: {
                    type: 'string',
                    description: 'Alternative CSS selector (deprecated, use element)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            const text = await cdp.getText(selector)
            return {
                success: true,
                finished: false,
                message: `Retrieved text from element: ${selector}`,
                data: {
                    text,
                    selector
                }
            }
        } catch (error: any) {
            return this.failure(`Failed to get text: ${error.message}`)
        }
    }
}

export class GetAttributeHandler extends BaseActionHandler {
    readonly name = 'GetAttribute'
    readonly description = 'Get attribute value of an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        if (!params.attribute) {
            return 'Attribute parameter is required'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['attribute'],
            properties: {
                attribute: {
                    type: 'string',
                    description: 'Name of the attribute to get'
                },
                element: {
                    type: 'string',
                    description: 'CSS selector of the element'
                },
                selector: {
                    type: 'string',
                    description: 'Alternative CSS selector (deprecated, use element)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            const {attribute} = params

            if (!selector) {
                return this.failure('Element selector is required')
            }

            const value = await cdp.getAttribute(selector, attribute)
            return {
                success: true,
                finished: false,
                message: `Retrieved attribute "${attribute}" from element: ${selector}`,
                data: {
                    attribute,
                    value,
                    selector
                }
            }
        } catch (error: any) {
            return this.failure(`Failed to get attribute: ${error.message}`)
        }
    }
}

export class ExecuteScriptHandler extends BaseActionHandler {
    readonly name = 'ExecuteScript'
    readonly description = 'Execute JavaScript code in the page context'

    validate(params: Record<string, any>): boolean | string {
        if (!params.script) {
            return 'Script parameter is required'
        }
        if (typeof params.script !== 'string') {
            return 'Script must be a string'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['script'],
            properties: {
                script: {
                    type: 'string',
                    description: 'JavaScript code to execute'
                },
                returnByValue: {
                    type: 'boolean',
                    description: 'Whether to return the result as a JSON value (default: true)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {script, returnByValue = true} = params
            const result = await cdp.evaluate(script, returnByValue)

            return {
                success: true,
                finished: false,
                message: `Executed script successfully`,
                data: {
                    result,
                    script
                }
            }
        } catch (error: any) {
            return this.failure(`Failed to execute script: ${error.message}`)
        }
    }
}

export class GetPageInfoHandler extends BaseActionHandler {
    readonly name = 'GetPageInfo'
    readonly description = 'Get current page information (URL, title, etc.)'

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const pageInfo = await cdp.evaluate(`
        (function() {
          return {
            url: window.location.href,
            title: document.title,
            userAgent: navigator.userAgent,
            readyState: document.readyState,
            timestamp: Date.now()
          }
        })()
      `)

            return {
                success: true,
                finished: false,
                message: 'Retrieved page information',
                data: pageInfo
            }
        } catch (error: any) {
            return this.failure(`Failed to get page info: ${error.message}`)
        }
    }
}
