import type {ActionHandler, ActionResult} from './index'
import {createSelectorHelpers, executeScript} from './chrome-api'

/**
 * Type action handler - types text into input fields
 */
export class TypeHandler implements ActionHandler {
    readonly name = 'Type'

    validate(action: Record<string, any>): true | string {
        if (!action.text && action.text !== '') {
            return 'Text parameter is required for Type action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const {text, element, selector} = action
            const targetSelector = element || selector

            // Inject helper functions
            await executeScript(tabId, createSelectorHelpers)

            if (targetSelector) {
                // Type into specific element
                const result = await executeScript(tabId, () => {
                    const selector = arguments[0]
                    const text = arguments[1]

                    const element = document.querySelector(selector)
                    if (!element) {
                        return {success: false, message: `Element not found: ${selector}`}
                    }

                    // Check if element is an input, textarea, or contenteditable
                    if (!['INPUT', 'TEXTAREA'].includes(element.tagName) && !element.isContentEditable) {
                        return {success: false, message: `Element is not an input field: ${selector}`}
                    }

                    try {
                        // Focus the element
                        element.focus()

                        // Clear existing content if it's an input or textarea
                        if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                            element.value = ''
                        } else if (element.isContentEditable) {
                            element.textContent = ''
                        }

                        // Type the text
                        element.value = text

                        // Trigger input events
                        const inputEvent = new Event('input', {bubbles: true})
                        const changeEvent = new Event('change', {bubbles: true})

                        element.dispatchEvent(inputEvent)
                        element.dispatchEvent(changeEvent)

                        return {success: true, message: `Typed "${text}" into ${selector}`}
                    } catch (error) {
                        return {success: false, message: `Failed to type text: ${error}`}
                    }
                }, targetSelector, text)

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
            } else {
                // Type into currently focused element
                const result = await executeScript(tabId, () => {
                    const text = arguments[0]

                    const activeElement = document.activeElement
                    if (!activeElement) {
                        return {success: false, message: 'No element is currently focused'}
                    }

                    // Check if element is an input, textarea, or contenteditable
                    if (!['INPUT', 'TEXTAREA'].includes(activeElement.tagName) && !activeElement.isContentEditable) {
                        return {success: false, message: 'Focused element is not an input field'}
                    }

                    try {
                        // Clear existing content if it's an input or textarea
                        if (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA') {
                            activeElement.value = ''
                        } else if (activeElement.isContentEditable) {
                            activeElement.textContent = ''
                        }

                        // Type the text
                        activeElement.value = text

                        // Trigger input events
                        const inputEvent = new Event('input', {bubbles: true})
                        const changeEvent = new Event('change', {bubbles: true})

                        activeElement.dispatchEvent(inputEvent)
                        activeElement.dispatchEvent(changeEvent)

                        return {success: true, message: `Typed "${text}" into focused element`}
                    } catch (error) {
                        return {success: false, message: `Failed to type text: ${error}`}
                    }
                }, text)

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
            }
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to type text: ${(error as Error).message}`
            }
        }
    }
}

/**
 * KeyPress action handler - presses keyboard keys
 */
export class KeyPressHandler implements ActionHandler {
    readonly name = 'KeyPress'

    validate(action: Record<string, any>): true | string {
        if (!action.key) {
            return 'Key parameter is required for KeyPress action'
        }

        const validKeys = [
            'Enter', 'Tab', 'Escape', 'Backspace', 'Delete',
            'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
            'Home', 'End', 'PageUp', 'PageDown',
            'Space', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
            'Ctrl+A', 'Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+Z', 'Ctrl+Y',
            'Shift+Tab'
        ]

        if (!validKeys.includes(action.key) && action.key.length !== 1) {
            return `Invalid key: ${action.key}. Valid keys: ${validKeys.join(', ')}, or single characters`
        }

        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const {key} = action

            const result = await executeScript(tabId, () => {
                const key = arguments[0]

                const activeElement = document.activeElement
                if (!activeElement) {
                    return {success: false, message: 'No element is currently focused'}
                }

                try {
                    let event
                    let keyName = key
                    let keyCode = 0
                    let ctrlKey = false
                    let shiftKey = false
                    let altKey = false

                    // Parse special keys
                    if (key.startsWith('Ctrl+')) {
                        ctrlKey = true
                        keyName = key.substring(5)
                    }

                    if (key.startsWith('Shift+')) {
                        shiftKey = true
                        keyName = key.substring(6)
                    }

                    // Key mappings
                    const keyMap: Record<string, number> = {
                        'Enter': 13,
                        'Tab': 9,
                        'Escape': 27,
                        'Backspace': 8,
                        'Delete': 46,
                        'ArrowUp': 38,
                        'ArrowDown': 40,
                        'ArrowLeft': 37,
                        'ArrowRight': 39,
                        'Home': 36,
                        'End': 35,
                        'PageUp': 33,
                        'PageDown': 34,
                        'Space': 32,
                        'F1': 112, 'F2': 113, 'F3': 114, 'F4': 115, 'F5': 116,
                        'F6': 117, 'F7': 118, 'F8': 119, 'F9': 120, 'F10': 121,
                        'F11': 122, 'F12': 123
                    }

                    if (keyMap[keyName]) {
                        keyCode = keyMap[keyName]
                    } else if (keyName.length === 1) {
                        keyCode = keyName.charCodeAt(0)
                    }

                    // Create keyboard events
                    const downEvent = new KeyboardEvent('keydown', {
                        key: keyName,
                        code: keyName,
                        keyCode: keyCode,
                        which: keyCode,
                        bubbles: true,
                        cancelable: true,
                        ctrlKey,
                        shiftKey,
                        altKey
                    })

                    const upEvent = new KeyboardEvent('keyup', {
                        key: keyName,
                        code: keyName,
                        keyCode: keyCode,
                        which: keyCode,
                        bubbles: true,
                        cancelable: true,
                        ctrlKey,
                        shiftKey,
                        altKey
                    })

                    // Dispatch events
                    activeElement.dispatchEvent(downEvent)
                    activeElement.dispatchEvent(upEvent)

                    return {success: true, message: `Pressed key: ${key}`}
                } catch (error) {
                    return {success: false, message: `Failed to press key: ${error}`}
                }
            }, key)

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
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to press key: ${(error as Error).message}`
            }
        }
    }
}

/**
 * Focus action handler - focuses on elements
 */
export class FocusHandler implements ActionHandler {
    readonly name = 'Focus'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for Focus action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            const result = await executeScript(tabId, () => {
                const selector = arguments[0]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                try {
                    element.focus()

                    // Scroll element into view if needed
                    element.scrollIntoView({behavior: 'smooth', block: 'center'})

                    return {success: true, message: `Focused on element: ${selector}`}
                } catch (error) {
                    return {success: false, message: `Failed to focus on element: ${error}`}
                }
            }, selector)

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
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to focus on element: ${(error as Error).message}`
            }
        }
    }
}

/**
 * Clear action handler - clears input fields
 */
export class ClearHandler implements ActionHandler {
    readonly name = 'Clear'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for Clear action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector

            const result = await executeScript(tabId, () => {
                const selector = arguments[0]

                const element = document.querySelector(selector)
                if (!element) {
                    return {success: false, message: `Element not found: ${selector}`}
                }

                // Check if element is an input, textarea, or contenteditable
                if (!['INPUT', 'TEXTAREA'].includes(element.tagName) && !element.isContentEditable) {
                    return {success: false, message: `Element is not an input field: ${selector}`}
                }

                try {
                    // Focus the element first
                    element.focus()

                    // Clear the content
                    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                        element.value = ''
                    } else if (element.isContentEditable) {
                        element.textContent = ''
                    }

                    // Trigger events
                    const inputEvent = new Event('input', {bubbles: true})
                    const changeEvent = new Event('change', {bubbles: true})

                    element.dispatchEvent(inputEvent)
                    element.dispatchEvent(changeEvent)

                    return {success: true, message: `Cleared element: ${selector}`}
                } catch (error) {
                    return {success: false, message: `Failed to clear element: ${error}`}
                }
            }, selector)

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
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to clear element: ${(error as Error).message}`
            }
        }
    }
}

/**
 * SelectOption action handler - selects options in dropdown menus
 */
export class SelectOptionHandler implements ActionHandler {
    readonly name = 'SelectOption'

    validate(action: Record<string, any>): true | string {
        if (!action.element && !action.selector) {
            return 'Element or selector parameter is required for SelectOption action'
        }
        if (!action.value) {
            return 'Value parameter is required for SelectOption action'
        }
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        try {
            const selector = action.element || action.selector
            const value = action.value

            const result = await executeScript(tabId, () => {
                const selector = arguments[0]
                const value = arguments[1]

                const selectElement = document.querySelector(selector)
                if (!selectElement) {
                    return {success: false, message: `Select element not found: ${selector}`}
                }

                if (selectElement.tagName !== 'SELECT') {
                    return {success: false, message: `Element is not a select dropdown: ${selector}`}
                }

                try {
                    // Find the option by value or text
                    let option = selectElement.querySelector(`option[value="${value}"]`)
                    if (!option) {
                        // Try to find by text content
                        const options = selectElement.querySelectorAll('option')
                        for (const opt of options) {
                            if (opt.textContent?.trim() === value) {
                                option = opt
                                break
                            }
                        }
                    }

                    if (!option) {
                        return {success: false, message: `Option not found with value/text: ${value}`}
                    }

                    // Select the option
                    selectElement.value = option.value

                    // Trigger events
                    const changeEvent = new Event('change', {bubbles: true})
                    selectElement.dispatchEvent(changeEvent)

                    return {success: true, message: `Selected option: ${value}`}
                } catch (error) {
                    return {success: false, message: `Failed to select option: ${error}`}
                }
            }, selector, value)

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
        } catch (error) {
            return {
                success: false,
                shouldFinish: false,
                message: `Failed to select option: ${(error as Error).message}`
            }
        }
    }
}
