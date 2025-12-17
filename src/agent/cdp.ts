/**
 * Chrome DevTools Protocol handler
 * Communicates with service worker to execute CDP commands
 */

import type {ActionResult, PageInfo} from './types'
import {failureResult, finishResult, successResult} from './actions'

/**
 * Send CDP command to service worker
 */
async function sendCDPCommand(command: string, params: Record<string, any> = {}): Promise<any> {
    return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
            {type: 'CDP_COMMAND', command, params},
            (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message))
                } else if (response?.error) {
                    reject(new Error(response.error))
                } else {
                    resolve(response?.result)
                }
            }
        )
    })
}

/**
 * Get current page info (URL, title, HTML)
 */
export async function getPageInfo(): Promise<PageInfo> {
    const result = await sendCDPCommand('GET_PAGE_INFO')
    return {
        url: result.url || '',
        title: result.title || '',
        html: result.html || ''
    }
}

/**
 * CDP Action Handler
 */
export class CDPActionHandler {
    private confirmationCallback: (message: string) => Promise<boolean>
    private takeoverCallback: (message: string) => Promise<void>

    constructor(
        confirmationCallback?: (message: string) => Promise<boolean>,
        takeoverCallback?: (message: string) => Promise<void>
    ) {
        this.confirmationCallback = confirmationCallback || this.defaultConfirmation
        this.takeoverCallback = takeoverCallback || this.defaultTakeover
    }

    /**
     * Execute an action
     */
    async execute(action: Record<string, any>): Promise<ActionResult> {
        const actionType = action._metadata

        if (actionType === 'finish') {
            return finishResult(action.message || 'Task completed')
        }

        if (actionType !== 'do') {
            return failureResult(`Unknown action type: ${actionType}`)
        }

        const actionName = action.action
        const handler = this.getHandler(actionName)

        if (!handler) {
            return failureResult(`Unknown action: ${actionName}`)
        }

        try {
            return await handler.call(this, action)
        } catch (e: any) {
            return failureResult(`Action failed: ${e.message}`)
        }
    }

    private getHandler(actionName: string): ((action: Record<string, any>) => Promise<ActionResult>) | null {
        const handlers: Record<string, (action: Record<string, any>) => Promise<ActionResult>> = {
            'Navigate': this.handleNavigate,
            'Click': this.handleClick,
            'Type': this.handleType,
            'KeyPress': this.handleKeyPress,
            'Scroll': this.handleScroll,
            'Hover': this.handleHover,
            'DoubleClick': this.handleDoubleClick,
            'RightClick': this.handleRightClick,
            'DragDrop': this.handleDragDrop,
            'SelectOption': this.handleSelectOption,
            'Focus': this.handleFocus,
            'Clear': this.handleClear,
            'GetHTML': this.handleGetHTML,
            'GetText': this.handleGetText,
            'GetAttribute': this.handleGetAttribute,
            'Evaluate': this.handleEvaluate,
            'WaitForElement': this.handleWaitForElement,
            'WaitForNavigation': this.handleWaitForNavigation,
            'Wait': this.handleWait,
            'Back': this.handleBack,
            'Forward': this.handleForward,
            'Refresh': this.handleRefresh,
            'NewTab': this.handleNewTab,
            'CloseTab': this.handleCloseTab,
            'SwitchTab': this.handleSwitchTab,
            'SetViewport': this.handleSetViewport,
            'Take_over': this.handleTakeover,
            'Interact': this.handleInteract,
            'Note': this.handleNote,
            'Call_API': this.handleCallAPI
        }
        return handlers[actionName] || null
    }

    // Action handlers
    private async handleNavigate(action: Record<string, any>): Promise<ActionResult> {
        const url = action.url
        if (!url) return failureResult('No URL specified')
        await sendCDPCommand('NAVIGATE', {url})
        return successResult(`Navigated to ${url}`)
    }

    private async handleClick(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')

        // Check for sensitive operation
        if (action.message) {
            const confirmed = await this.confirmationCallback(action.message)
            if (!confirmed) {
                return finishResult('User cancelled sensitive operation')
            }
        }

        await sendCDPCommand('CLICK', {selector})
        return successResult(`Clicked ${selector}`)
    }

    private async handleType(action: Record<string, any>): Promise<ActionResult> {
        const text = action.text || ''
        const selector = action.selector

        if (selector) {
            await sendCDPCommand('FOCUS', {selector})
            await this.delay(100)
        }

        await sendCDPCommand('TYPE', {text})
        return successResult(`Typed text`)
    }

    private async handleKeyPress(action: Record<string, any>): Promise<ActionResult> {
        const key = action.key
        if (!key) return failureResult('No key specified')
        await sendCDPCommand('KEY_PRESS', {key})
        return successResult(`Pressed ${key}`)
    }

    private async handleScroll(action: Record<string, any>): Promise<ActionResult> {
        const direction = action.direction
        const distance = action.distance || 500
        const selector = action.selector
        const deltaX = action.deltaX || 0
        const deltaY = action.deltaY || 0

        if (selector) {
            await sendCDPCommand('SCROLL_ELEMENT', {selector, deltaX, deltaY})
        } else if (direction) {
            await sendCDPCommand('SCROLL', {direction, distance})
        } else {
            await sendCDPCommand('SCROLL_ELEMENT', {deltaX, deltaY})
        }
        return successResult('Scrolled')
    }

    private async handleHover(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('HOVER', {selector})
        return successResult(`Hovered over ${selector}`)
    }

    private async handleDoubleClick(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('DOUBLE_CLICK', {selector})
        return successResult(`Double clicked ${selector}`)
    }

    private async handleRightClick(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('RIGHT_CLICK', {selector})
        return successResult(`Right clicked ${selector}`)
    }

    private async handleDragDrop(action: Record<string, any>): Promise<ActionResult> {
        const sourceSelector = action.sourceSelector
        const targetSelector = action.targetSelector
        if (!sourceSelector || !targetSelector) {
            return failureResult('Missing source or target selector')
        }
        await sendCDPCommand('DRAG_DROP', {sourceSelector, targetSelector})
        return successResult('Drag and drop completed')
    }

    private async handleSelectOption(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        const value = action.value
        if (!selector || !value) return failureResult('Missing selector or value')
        await sendCDPCommand('SELECT_OPTION', {selector, value})
        return successResult(`Selected ${value}`)
    }

    private async handleFocus(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('FOCUS', {selector})
        return successResult(`Focused ${selector}`)
    }

    private async handleClear(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('CLEAR', {selector})
        return successResult(`Cleared ${selector}`)
    }

    private async handleGetHTML(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        const result = await sendCDPCommand('GET_HTML', {selector})
        return successResult('Got HTML', result)
    }

    private async handleGetText(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        if (!selector) return failureResult('No selector specified')
        const result = await sendCDPCommand('GET_TEXT', {selector})
        return successResult('Got text', result)
    }

    private async handleGetAttribute(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        const attribute = action.attribute
        if (!selector || !attribute) return failureResult('Missing selector or attribute')
        const result = await sendCDPCommand('GET_ATTRIBUTE', {selector, attribute})
        return successResult('Got attribute', result)
    }

    private async handleEvaluate(action: Record<string, any>): Promise<ActionResult> {
        const script = action.script
        if (!script) return failureResult('No script specified')
        const result = await sendCDPCommand('EVALUATE', {script})
        return successResult('Script executed', result)
    }

    private async handleWaitForElement(action: Record<string, any>): Promise<ActionResult> {
        const selector = action.selector
        const timeout = action.timeout || 5000
        if (!selector) return failureResult('No selector specified')
        await sendCDPCommand('WAIT_FOR_ELEMENT', {selector, timeout})
        return successResult(`Element ${selector} found`)
    }

    private async handleWaitForNavigation(action: Record<string, any>): Promise<ActionResult> {
        const timeout = action.timeout || 30000
        await sendCDPCommand('WAIT_FOR_NAVIGATION', {timeout})
        return successResult('Navigation completed')
    }

    private async handleWait(action: Record<string, any>): Promise<ActionResult> {
        const duration = action.duration || 1000
        await this.delay(duration)
        return successResult(`Waited ${duration}ms`)
    }

    private async handleBack(_action: Record<string, any>): Promise<ActionResult> {
        await sendCDPCommand('BACK')
        return successResult('Navigated back')
    }

    private async handleForward(_action: Record<string, any>): Promise<ActionResult> {
        await sendCDPCommand('FORWARD')
        return successResult('Navigated forward')
    }

    private async handleRefresh(_action: Record<string, any>): Promise<ActionResult> {
        await sendCDPCommand('REFRESH')
        return successResult('Page refreshed')
    }

    private async handleNewTab(action: Record<string, any>): Promise<ActionResult> {
        const url = action.url || 'about:blank'
        await sendCDPCommand('NEW_TAB', {url})
        return successResult(`Opened new tab: ${url}`)
    }

    private async handleCloseTab(_action: Record<string, any>): Promise<ActionResult> {
        await sendCDPCommand('CLOSE_TAB')
        return successResult('Tab closed')
    }

    private async handleSwitchTab(action: Record<string, any>): Promise<ActionResult> {
        const tabId = action.tabId
        if (!tabId) return failureResult('No tabId specified')
        await sendCDPCommand('SWITCH_TAB', {tabId})
        return successResult(`Switched to tab ${tabId}`)
    }

    private async handleSetViewport(action: Record<string, any>): Promise<ActionResult> {
        const width = action.width || 1920
        const height = action.height || 1080
        await sendCDPCommand('SET_VIEWPORT', {width, height})
        return successResult(`Viewport set to ${width}x${height}`)
    }

    private async handleTakeover(action: Record<string, any>): Promise<ActionResult> {
        const message = action.message || 'User intervention required'
        await this.takeoverCallback(message)
        return successResult('User takeover completed')
    }

    private async handleInteract(_action: Record<string, any>): Promise<ActionResult> {
        return successResult('User interaction required')
    }

    private async handleNote(action: Record<string, any>): Promise<ActionResult> {
        const message = action.message
        console.log('[Note]', message)
        return successResult('Note recorded')
    }

    private async handleCallAPI(action: Record<string, any>): Promise<ActionResult> {
        const instruction = action.instruction
        console.log('[Call API]', instruction)
        return successResult('API called')
    }

    // Utility methods
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms))
    }

    private async defaultConfirmation(message: string): Promise<boolean> {
        return window.confirm(`Sensitive operation: ${message}\n\nConfirm?`)
    }

    private async defaultTakeover(message: string): Promise<void> {
        alert(`${message}\n\nClick OK after completing manual operation.`)
    }
}
