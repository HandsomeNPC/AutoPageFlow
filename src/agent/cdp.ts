/**
 * CDP Executor - Chrome DevTools Protocol executor
 * Directly uses chrome.debugger.sendCommand from sidebar
 */

import type {ActionResult, PageInfo} from './types'
import {failureResult, finishResult} from './actions'
import {handlerRegistry} from './handler'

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

  async captureScreenshot(format: 'png' | 'jpeg' = 'png', quality?: number): Promise<string> {
    const params: any = {format}
    if (format === 'jpeg' && quality) {
      params.quality = quality
    }
    const result = await this.send('Page.captureScreenshot', params)
    return result.data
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
  async getHTML(selector?: string): Promise<string> {
    if (selector) {
      return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.outerHTML`)
    }
    return await this.evaluate('document.documentElement.outerHTML')
  }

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

  async getText(selector: string): Promise<string> {
    return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText`)
  }

  async getAttribute(selector: string, attribute: string): Promise<string | null> {
    return await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.getAttribute(${JSON.stringify(attribute)})`)
  }

  async waitForElement(selector: string, timeout = 10000): Promise<void> {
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
 * CDP Action Handler - executes actions using Handler Registry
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

  async attachToTab(tabId: number): Promise<void> {
    await cdp.attach(tabId)
  }

  async captureScreenshot(format: 'png' | 'jpeg' = 'png', quality?: number): Promise<string> {
    return await cdp.captureScreenshot(format, quality)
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
    const handler = handlerRegistry.get(actionName)

    if (!handler) {
      const availableActions = handlerRegistry.getNames().join(', ')
      return failureResult(`Unknown action: ${actionName}. Available actions: ${availableActions}`)
    }

    try {
      // Validate parameters if handler provides validation
      if (handler.validate) {
        const validation = handler.validate(action)
        if (validation !== true) {
          return failureResult(`Invalid parameters for ${actionName}: ${validation}`)
        }
      }

      // Handle special confirmation for sensitive operations
      if (action.message && ['Click', 'DoubleClick', 'RightClick'].includes(actionName)) {
        const confirmed = await this.confirmationCallback(action.message)
        if (!confirmed) {
          return finishResult('User cancelled sensitive operation')
        }
      }

      // Execute the handler
      return await handler.execute(cdp, action)
    } catch (e: any) {
      return failureResult(`Action "${actionName}" failed: ${e.message}`)
    }
  }

  // Legacy methods for backward compatibility
  private async defaultConfirmation(message: string): Promise<boolean> {
    return window.confirm(`Sensitive operation: ${message}\n\nConfirm?`)
  }

  private async defaultTakeover(message: string): Promise<void> {
    alert(`${message}\n\nClick OK after completing manual operation.`)
  }
}
