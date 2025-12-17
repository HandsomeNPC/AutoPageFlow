/**
 * CDP Executor - Chrome DevTools Protocol executor
 * Directly uses chrome.debugger.sendCommand from sidebar
 */

import type {ActionResult, PageInfo} from './types'
import {failureResult, finishResult, successResult} from './actions'

/**
 * CDP Executor class - calls chrome.debugger directly
 */
export class CDPExecutor {
  private target: { tabId: number } | null = null

  // Attach debugger to tab
  async attach(tabId: number): Promise<boolean> {
    if (this.target?.tabId === tabId) return true
    try {
      await chrome.debugger.attach({tabId}, '1.3')
      this.target = {tabId}
      return true
    } catch (e) {
      console.error('Attach failed:', e)
      return false
    }
  }

  // Detach debugger
  async detach(): Promise<void> {
    if (this.target) {
      try {
        await chrome.debugger.detach(this.target)
      } catch (e) {
      }
      this.target = null
    }
  }

  // Core CDP command executor
  async send(method: string, params: Record<string, any> = {}): Promise<any> {
    if (!this.target) throw new Error('No debugger attached')
    return await chrome.debugger.sendCommand(this.target, method, params)
  }

  // Get current tab and attach
  async attachToActiveTab(): Promise<number> {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
    if (!tab?.id) throw new Error('No active tab')
    await this.attach(tab.id)
    return tab.id
  }

  // ==================== Runtime Domain ====================
  async evaluate(expression: string, returnByValue = true): Promise<any> {
    const result = await this.send('Runtime.evaluate', {expression, returnByValue})
    return result.result?.value
  }

  // ==================== Page Domain ====================
  async navigate(url: string): Promise<void> {
    await this.send('Page.navigate', {url})
  }

  async reload(): Promise<void> {
    await this.send('Page.reload')
  }

  // ==================== Input Domain ====================
  async dispatchMouseEvent(type: string, x: number, y: number, options: Record<string, any> = {}): Promise<void> {
    await this.send('Input.dispatchMouseEvent', {type, x, y, ...options})
  }

  async dispatchKeyEvent(type: string, keyInfo: Record<string, any>): Promise<void> {
    await this.send('Input.dispatchKeyEvent', {type, ...keyInfo})
  }

  async insertText(text: string): Promise<void> {
    await this.send('Input.insertText', {text})
  }

  // ==================== Emulation Domain ====================
  async setViewport(width: number, height: number): Promise<void> {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: false
    })
  }

  // ==================== High-level helpers ====================
  async getElementCenter(selector: string): Promise<{ x: number; y: number } | null> {
    return await this.evaluate(`
      (function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      })()
    `)
  }

  async click(selector: string): Promise<void> {
    const coords = await this.getElementCenter(selector)
    if (!coords) throw new Error(`Element not found: ${selector}`)
    await this.dispatchMouseEvent('mousePressed', coords.x, coords.y, {button: 'left', clickCount: 1})
    await this.dispatchMouseEvent('mouseReleased', coords.x, coords.y, {button: 'left', clickCount: 1})
  }

  async doubleClick(selector: string): Promise<void> {
    const coords = await this.getElementCenter(selector)
    if (!coords) throw new Error(`Element not found: ${selector}`)
    await this.dispatchMouseEvent('mousePressed', coords.x, coords.y, {button: 'left', clickCount: 2})
    await this.dispatchMouseEvent('mouseReleased', coords.x, coords.y, {button: 'left', clickCount: 2})
  }

  async rightClick(selector: string): Promise<void> {
    const coords = await this.getElementCenter(selector)
    if (!coords) throw new Error(`Element not found: ${selector}`)
    await this.dispatchMouseEvent('mousePressed', coords.x, coords.y, {button: 'right', clickCount: 1})
    await this.dispatchMouseEvent('mouseReleased', coords.x, coords.y, {button: 'right', clickCount: 1})
  }

  async hover(selector: string): Promise<void> {
    const coords = await this.getElementCenter(selector)
    if (!coords) throw new Error(`Element not found: ${selector}`)
    await this.dispatchMouseEvent('mouseMoved', coords.x, coords.y)
  }

  async scroll(deltaX: number, deltaY: number, x = 400, y = 300): Promise<void> {
    await this.dispatchMouseEvent('mouseWheel', x, y, {deltaX, deltaY})
  }

  async type(text: string): Promise<void> {
    await this.insertText(text)
  }

  async keyPress(key: string): Promise<void> {
    const keyMap: Record<string, { key: string; code: string; windowsVirtualKeyCode: number }> = {
      'Enter': {key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13},
      'Tab': {key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9},
      'Escape': {key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27},
      'Backspace': {key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8},
      'Delete': {key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46},
      'ArrowUp': {key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38},
      'ArrowDown': {key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40},
      'ArrowLeft': {key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37},
      'ArrowRight': {key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39}
    }
    const info = keyMap[key] || {key, code: key, windowsVirtualKeyCode: 0}
    await this.dispatchKeyEvent('keyDown', info)
    await this.dispatchKeyEvent('keyUp', info)
  }

  async focus(selector: string): Promise<void> {
    await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.focus()`)
  }

  async clear(selector: string): Promise<void> {
    await this.evaluate(`
      (function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (el) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
      })()
    `)
  }

  async selectOption(selector: string, value: string): Promise<void> {
    await this.evaluate(`
      (function() {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (el) { el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('change', { bubbles: true })); }
      })()
    `)
  }

  async getHTML(selector?: string): Promise<string> {
    if (selector) {
      return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.outerHTML`)
    }
    return await this.evaluate('document.documentElement.outerHTML')
  }

  async getText(selector: string): Promise<string> {
    return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText`)
  }

  async getAttribute(selector: string, attribute: string): Promise<string | null> {
    return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.getAttribute(${JSON.stringify(attribute)})`)
  }

  async waitForElement(selector: string, timeout = 5000): Promise<boolean> {
    const startTime = Date.now()
    while (Date.now() - startTime < timeout) {
      const found = await this.evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)
      if (found) return true
      await this.delay(100)
    }
    throw new Error(`Timeout waiting for: ${selector}`)
  }

  async dragDrop(sourceSelector: string, targetSelector: string): Promise<void> {
    const source = await this.getElementCenter(sourceSelector)
    const target = await this.getElementCenter(targetSelector)
    if (!source) throw new Error(`Source not found: ${sourceSelector}`)
    if (!target) throw new Error(`Target not found: ${targetSelector}`)
    await this.dispatchMouseEvent('mousePressed', source.x, source.y, {button: 'left'})
    await this.dispatchMouseEvent('mouseMoved', target.x, target.y)
    await this.dispatchMouseEvent('mouseReleased', target.x, target.y, {button: 'left'})
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// Global CDP executor instance
export const cdp = new CDPExecutor()

/**
 * Get current page info (URL, title, HTML)
 */
export async function getPageInfo(): Promise<PageInfo> {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
  if (!tab?.id) throw new Error('No active tab')

  await cdp.attach(tab.id)
  const html = await cdp.getHTML()

  return {
    url: tab.url || '',
    title: tab.title || '',
    html: html || ''
  }
}

/**
 * CDP Action Handler - executes actions using CDPExecutor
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

  async execute(action: Record<string, any>): Promise<ActionResult> {
    const actionType = action._metadata

    if (actionType === 'finish') {
      return finishResult(action.message || 'Task completed')
    }

    if (actionType !== 'do') {
      return failureResult(`Unknown action type: ${actionType}`)
    }

    // Ensure debugger is attached
    await cdp.attachToActiveTab()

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

  // Action handlers using CDPExecutor directly
  private async handleNavigate(action: Record<string, any>): Promise<ActionResult> {
    const url = action.url
    if (!url) return failureResult('No URL specified')
    await cdp.navigate(url)
    await this.delay(1000)
    return successResult(`Navigated to ${url}`)
  }

  private async handleClick(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')

    if (action.message) {
      const confirmed = await this.confirmationCallback(action.message)
      if (!confirmed) {
        return finishResult('User cancelled sensitive operation')
      }
    }

    await cdp.click(selector)
    return successResult(`Clicked ${selector}`)
  }

  private async handleType(action: Record<string, any>): Promise<ActionResult> {
    const text = action.text || ''
    const selector = action.selector

    if (selector) {
      await cdp.focus(selector)
      await this.delay(100)
    }

    await cdp.type(text)
    return successResult('Typed text')
  }

  private async handleKeyPress(action: Record<string, any>): Promise<ActionResult> {
    const key = action.key
    if (!key) return failureResult('No key specified')
    await cdp.keyPress(key)
    return successResult(`Pressed ${key}`)
  }

  private async handleScroll(action: Record<string, any>): Promise<ActionResult> {
    const direction = action.direction
    const distance = action.distance || 500
    const selector = action.selector
    const deltaX = action.deltaX || 0
    const deltaY = action.deltaY || 0

    if (selector) {
      const coords = await cdp.getElementCenter(selector)
      if (coords) {
        await cdp.scroll(deltaX, deltaY, coords.x, coords.y)
      }
    } else if (direction) {
      const deltas: Record<string, [number, number]> = {
        up: [0, -distance], down: [0, distance], left: [-distance, 0], right: [distance, 0]
      }
      const [dx, dy] = deltas[direction] || [0, distance]
      await cdp.scroll(dx, dy)
    } else {
      await cdp.scroll(deltaX, deltaY)
    }
    return successResult('Scrolled')
  }

  private async handleHover(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    await cdp.hover(selector)
    return successResult(`Hovered over ${selector}`)
  }

  private async handleDoubleClick(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    await cdp.doubleClick(selector)
    return successResult(`Double clicked ${selector}`)
  }

  private async handleRightClick(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    await cdp.rightClick(selector)
    return successResult(`Right clicked ${selector}`)
  }

  private async handleDragDrop(action: Record<string, any>): Promise<ActionResult> {
    const {sourceSelector, targetSelector} = action
    if (!sourceSelector || !targetSelector) return failureResult('Missing selectors')
    await cdp.dragDrop(sourceSelector, targetSelector)
    return successResult('Drag and drop completed')
  }

  private async handleSelectOption(action: Record<string, any>): Promise<ActionResult> {
    const {selector, value} = action
    if (!selector || !value) return failureResult('Missing selector or value')
    await cdp.selectOption(selector, value)
    return successResult(`Selected ${value}`)
  }

  private async handleFocus(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    await cdp.focus(selector)
    return successResult(`Focused ${selector}`)
  }

  private async handleClear(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    await cdp.clear(selector)
    return successResult(`Cleared ${selector}`)
  }

  private async handleGetHTML(action: Record<string, any>): Promise<ActionResult> {
    const result = await cdp.getHTML(action.selector)
    return successResult('Got HTML', result)
  }

  private async handleGetText(action: Record<string, any>): Promise<ActionResult> {
    const selector = action.selector
    if (!selector) return failureResult('No selector specified')
    const result = await cdp.getText(selector)
    return successResult('Got text', result)
  }

  private async handleGetAttribute(action: Record<string, any>): Promise<ActionResult> {
    const {selector, attribute} = action
    if (!selector || !attribute) return failureResult('Missing selector or attribute')
    const result = await cdp.getAttribute(selector, attribute)
    return successResult('Got attribute', result)
  }

  private async handleEvaluate(action: Record<string, any>): Promise<ActionResult> {
    const script = action.script
    if (!script) return failureResult('No script specified')
    const result = await cdp.evaluate(script)
    return successResult('Script executed', result)
  }

  private async handleWaitForElement(action: Record<string, any>): Promise<ActionResult> {
    const {selector, timeout = 5000} = action
    if (!selector) return failureResult('No selector specified')
    await cdp.waitForElement(selector, timeout)
    return successResult(`Element ${selector} found`)
  }

  private async handleWaitForNavigation(action: Record<string, any>): Promise<ActionResult> {
    await this.delay(Math.min(action.timeout || 2000, 2000))
    return successResult('Navigation completed')
  }

  private async handleWait(action: Record<string, any>): Promise<ActionResult> {
    const duration = action.duration || 1000
    await this.delay(duration)
    return successResult(`Waited ${duration}ms`)
  }

  private async handleBack(): Promise<ActionResult> {
    await cdp.evaluate('history.back()')
    await this.delay(500)
    return successResult('Navigated back')
  }

  private async handleForward(): Promise<ActionResult> {
    await cdp.evaluate('history.forward()')
    await this.delay(500)
    return successResult('Navigated forward')
  }

  private async handleRefresh(): Promise<ActionResult> {
    await cdp.reload()
    await this.delay(1000)
    return successResult('Page refreshed')
  }

  private async handleNewTab(action: Record<string, any>): Promise<ActionResult> {
    const url = action.url || 'about:blank'
    await chrome.tabs.create({url})
    return successResult(`Opened new tab: ${url}`)
  }

  private async handleCloseTab(): Promise<ActionResult> {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
    if (tab?.id) await chrome.tabs.remove(tab.id)
    return successResult('Tab closed')
  }

  private async handleSwitchTab(action: Record<string, any>): Promise<ActionResult> {
    const tabId = action.tabId
    if (!tabId) return failureResult('No tabId specified')
    await chrome.tabs.update(parseInt(tabId), {active: true})
    return successResult(`Switched to tab ${tabId}`)
  }

  private async handleSetViewport(action: Record<string, any>): Promise<ActionResult> {
    const width = action.width || 1920
    const height = action.height || 1080
    await cdp.setViewport(width, height)
    return successResult(`Viewport set to ${width}x${height}`)
  }

  private async handleTakeover(action: Record<string, any>): Promise<ActionResult> {
    const message = action.message || 'User intervention required'
    await this.takeoverCallback(message)
    return successResult('User takeover completed')
  }

  private async handleInteract(): Promise<ActionResult> {
    return successResult('User interaction required')
  }

  private async handleNote(action: Record<string, any>): Promise<ActionResult> {
    console.log('[Note]', action.message)
    return successResult('Note recorded')
  }

  private async handleCallAPI(action: Record<string, any>): Promise<ActionResult> {
    console.log('[Call API]', action.instruction)
    return successResult('API called')
  }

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
