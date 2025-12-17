/**
 * Interaction Handler
 * Handles user interaction actions like click, type, hover
 */

import {BaseActionHandler} from './base-handler'
import type {ActionResult} from '../types'
import type {CDPExecutor} from '../cdp'

export class ClickHandler extends BaseActionHandler {
    readonly name = 'Click'
    readonly description = 'Click on an element'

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
                    description: 'CSS selector or XPath of the element to click'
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

            await cdp.click(selector)
            return this.success(`Clicked on element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to click on element: ${error.message}`)
        }
    }
}

export class DoubleClickHandler extends BaseActionHandler {
    readonly name = 'DoubleClick'
    readonly description = 'Double click on an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        return true
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.doubleClick(selector)
            return this.success(`Double clicked on element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to double click on element: ${error.message}`)
        }
    }
}

export class RightClickHandler extends BaseActionHandler {
    readonly name = 'RightClick'
    readonly description = 'Right click on an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        return true
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.rightClick(selector)
            return this.success(`Right clicked on element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to right click on element: ${error.message}`)
        }
    }
}

export class HoverHandler extends BaseActionHandler {
    readonly name = 'Hover'
    readonly description = 'Hover over an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        return true
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.hover(selector)
            return this.success(`Hovered over element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to hover over element: ${error.message}`)
        }
    }
}

export class TypeHandler extends BaseActionHandler {
    readonly name = 'Type'
    readonly description = 'Type text into an input field'

    validate(params: Record<string, any>): boolean | string {
        if (!params.text && params.text !== '') {
            return 'Text parameter is required'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['text'],
            properties: {
                text: {
                    type: 'string',
                    description: 'Text to type'
                },
                element: {
                    type: 'string',
                    description: 'CSS selector of the input field (optional, uses focused element if not provided)'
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
            const {text, element, selector} = params
            const targetSelector = element || selector

            if (targetSelector) {
                // Focus the element first
                await cdp.focus(targetSelector)
                await cdp.type(text)
                return this.success(`Typed "${text}" into element: ${targetSelector}`)
            } else {
                // Type into currently focused element
                await cdp.type(text)
                return this.success(`Typed "${text}" into focused element`)
            }
        } catch (error: any) {
            return this.failure(`Failed to type text: ${error.message}`)
        }
    }
}

export class KeyPressHandler extends BaseActionHandler {
    readonly name = 'KeyPress'
    readonly description = 'Press a keyboard key'

    validate(params: Record<string, any>): boolean | string {
        if (!params.key) {
            return 'Key parameter is required'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['key'],
            properties: {
                key: {
                    type: 'string',
                    description: 'Key to press (Enter, Tab, Escape, Backspace, Delete, ArrowUp, ArrowDown, ArrowLeft, ArrowRight)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {key} = params
            await cdp.keyPress(key)
            return this.success(`Pressed key: ${key}`)
        } catch (error: any) {
            return this.failure(`Failed to press key: ${error.message}`)
        }
    }
}

export class ScrollHandler extends BaseActionHandler {
    readonly name = 'Scroll'
    readonly description = 'Scroll the page'

    validate(params: Record<string, any>): boolean | string {
        if (!params.direction) {
            return 'Direction parameter is required (up/down)'
        }
        if (!['up', 'down', 'left', 'right'].includes(params.direction)) {
            return 'Direction must be one of: up, down, left, right'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['direction'],
            properties: {
                direction: {
                    type: 'string',
                    enum: ['up', 'down', 'left', 'right'],
                    description: 'Direction to scroll'
                },
                amount: {
                    type: 'number',
                    description: 'Amount to scroll in pixels (default: 300)'
                }
            }
        }
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const {direction, amount = 300} = params

            let deltaX = 0
            let deltaY = 0

            switch (direction) {
                case 'up':
                    deltaY = -amount
                    break
                case 'down':
                    deltaY = amount
                    break
                case 'left':
                    deltaX = -amount
                    break
                case 'right':
                    deltaX = amount
                    break
            }

            await cdp.scroll(deltaX, deltaY)
            return this.success(`Scrolled ${direction} by ${amount} pixels`)
        } catch (error: any) {
            return this.failure(`Failed to scroll: ${error.message}`)
        }
    }
}

export class FocusHandler extends BaseActionHandler {
    readonly name = 'Focus'
    readonly description = 'Focus on an element'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        return true
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.focus(selector)
            return this.success(`Focused on element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to focus on element: ${error.message}`)
        }
    }
}

export class ClearHandler extends BaseActionHandler {
    readonly name = 'Clear'
    readonly description = 'Clear the content of an input field'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        return true
    }

    async execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = params.element || params.selector
            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.clear(selector)
            return this.success(`Cleared element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to clear element: ${error.message}`)
        }
    }
}

export class SelectOptionHandler extends BaseActionHandler {
    readonly name = 'SelectOption'
    readonly description = 'Select an option from a dropdown'

    validate(params: Record<string, any>): boolean | string {
        if (!params.element && !params.selector) {
            return 'Element or selector parameter is required'
        }
        if (!params.value) {
            return 'Value parameter is required'
        }
        return true
    }

    getSchema(): Record<string, any> {
        return {
            type: 'object',
            required: ['value'],
            properties: {
                value: {
                    type: 'string',
                    description: 'Value to select'
                },
                element: {
                    type: 'string',
                    description: 'CSS selector of the select element'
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
            const {value} = params

            if (!selector) {
                return this.failure('Element selector is required')
            }

            await cdp.selectOption(selector, value)
            return this.success(`Selected option "${value}" in element: ${selector}`)
        } catch (error: any) {
            return this.failure(`Failed to select option: ${error.message}`)
        }
    }
}
