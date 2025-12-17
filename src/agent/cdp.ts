/**
 * CDP Utility Functions - Chrome DevTools Protocol utilities
 * All functions are standalone utilities, no classes or instances
 */

import type {PageInfo} from './types'

// ==================== Debugger Management ====================

/**
 * Attach debugger to specific tab
 */
export async function attachDebugger(tabId: number): Promise<boolean> {
  try {
    await chrome.debugger.attach({tabId}, '1.3')
    return true
  } catch (e) {
    console.error('Attach failed:', e)
    return false
  }
}

/**
 * Detach debugger from specific tab
 */
export async function detachDebugger(tabId: number): Promise<void> {
  try {
    await chrome.debugger.detach({tabId})
  } catch (e) {
    // Ignore detach errors
  }
}

/**
 * Check if debugger is attached to tab
 */
export async function isDebuggerAttached(tabId: number): Promise<boolean> {
  try {
    const targets = await chrome.debugger.getTargets()
    return targets.some(target => target.tabId === tabId && target.attached)
  } catch (e) {
    return false
  }
}

/**
 * Send CDP command to specific tab
 */
export async function sendCommand(tabId: number, method: string, params: Record<string, any> = {}): Promise<any> {
  if (!await isDebuggerAttached(tabId)) {
    await attachDebugger(tabId)
  }
  return await chrome.debugger.sendCommand({tabId}, method, params)
}

// ==================== Tab Management ====================

/**
 * Get current active tab ID
 */
export async function getActiveTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
  if (!tab?.id) throw new Error('No active tab')
  return tab.id
}

/**
 * Get all tabs across all windows
 */
export async function getAllTabs(): Promise<Array<{
  tabId: number
  title: string
  url: string
  active: boolean
  windowId: number
}>> {
  const windows = await chrome.windows.getAll({populate: true})
  const allTabs = []

  for (const window of windows) {
    if (window.tabs) {
      for (const tab of window.tabs) {
        allTabs.push({
          tabId: tab.id!,
          title: tab.title || 'Untitled',
          url: tab.url || '',
          active: tab.active || false,
          windowId: window.id!
        })
      }
    }
  }

  return allTabs
}

/**
 * Switch to specific tab
 */
export async function switchToTab(tabId: number): Promise<void> {
  await chrome.tabs.update(tabId, {active: true})
  const currentWindow = await chrome.windows.getCurrent({populate: true})
  await chrome.windows.update(currentWindow.id!, {focused: true})
}

/**
 * Close specific tab
 */
export async function closeTab(tabId: number): Promise<void> {
  await chrome.tabs.remove(tabId)
}

/**
 * Create new tab
 */
export async function createNewTab(url?: string): Promise<number> {
  const newTab = await chrome.tabs.create({url: url || 'chrome://new'})
  return newTab.id!
}

// ==================== Runtime Domain ====================

/**
 * Execute JavaScript in page context
 */
export async function evaluateScript(tabId: number, expression: string, returnByValue = true): Promise<any> {
  const result = await sendCommand(tabId, 'Runtime.evaluate', {expression, returnByValue})
  return result.result?.value
}

// ==================== Page Domain ====================

/**
 * Navigate to URL
 */
export async function navigateTo(tabId: number, url: string): Promise<void> {
  await sendCommand(tabId, 'Page.navigate', {url})
}

/**
 * Reload current page
 */
export async function reloadPage(tabId: number): Promise<void> {
  await sendCommand(tabId, 'Page.reload')
}

/**
 * Capture screenshot
 */
export async function captureScreenshot(tabId: number, format: 'png' | 'jpeg' = 'png', quality?: number): Promise<string> {
  const params: any = {format}
  if (format === 'jpeg' && quality) {
    params.quality = quality
  }
  const result = await sendCommand(tabId, 'Page.captureScreenshot', params)
  return result.data
}

// ==================== Input Domain ====================

/**
 * Dispatch mouse event
 */
export async function dispatchMouseEvent(tabId: number, type: string, x: number, y: number, options: Record<string, any> = {}): Promise<void> {
  await sendCommand(tabId, 'Input.dispatchMouseEvent', {type, x, y, ...options})
}

/**
 * Dispatch keyboard event
 */
export async function dispatchKeyEvent(tabId: number, type: string, keyInfo: Record<string, any>): Promise<void> {
  await sendCommand(tabId, 'Input.dispatchKeyEvent', {type, ...keyInfo})
}

/**
 * Insert text
 */
export async function insertText(tabId: number, text: string): Promise<void> {
  await sendCommand(tabId, 'Input.insertText', {text})
}

// ==================== Emulation Domain ====================

/**
 * Set viewport size
 */
export async function setViewport(tabId: number, width: number, height: number): Promise<void> {
  await sendCommand(tabId, 'Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: false
  })
}

// ==================== High-level Helper Functions ====================

/**
 * Get HTML content from page or specific element
 */
export async function getHTML(tabId: number, selector?: string): Promise<string> {
  const expression = selector
      ? `document.querySelector(${JSON.stringify(selector)})?.outerHTML`
      : 'document.documentElement.outerHTML'
  return await evaluateScript(tabId, expression)
}

/**
 * Get element center coordinates
 */
export async function getElementCenter(tabId: number, selector: string): Promise<{ x: number; y: number } | null> {
  const expression = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()
  `
  return await evaluateScript(tabId, expression)
}

/**
 * Click on element
 */
export async function clickElement(tabId: number, selector: string): Promise<void> {
  const coords = await getElementCenter(tabId, selector)
  if (!coords) throw new Error(`Element not found: ${selector}`)

  await dispatchMouseEvent(tabId, 'mousePressed', coords.x, coords.y, {button: 'left', clickCount: 1})
  await dispatchMouseEvent(tabId, 'mouseReleased', coords.x, coords.y, {button: 'left', clickCount: 1})
}

/**
 * Double click on element
 */
export async function doubleClickElement(tabId: number, selector: string): Promise<void> {
  const coords = await getElementCenter(tabId, selector)
  if (!coords) throw new Error(`Element not found: ${selector}`)

  await dispatchMouseEvent(tabId, 'mousePressed', coords.x, coords.y, {button: 'left', clickCount: 2})
  await dispatchMouseEvent(tabId, 'mouseReleased', coords.x, coords.y, {button: 'left', clickCount: 2})
}

/**
 * Right click on element
 */
export async function rightClickElement(tabId: number, selector: string): Promise<void> {
  const coords = await getElementCenter(tabId, selector)
  if (!coords) throw new Error(`Element not found: ${selector}`)

  await dispatchMouseEvent(tabId, 'mousePressed', coords.x, coords.y, {button: 'right', clickCount: 1})
  await dispatchMouseEvent(tabId, 'mouseReleased', coords.x, coords.y, {button: 'right', clickCount: 1})
}

/**
 * Hover over element
 */
export async function hoverElement(tabId: number, selector: string): Promise<void> {
  const coords = await getElementCenter(tabId, selector)
  if (!coords) throw new Error(`Element not found: ${selector}`)

  await dispatchMouseEvent(tabId, 'mouseMoved', coords.x, coords.y)
}

/**
 * Scroll page or element
 */
export async function scrollPage(tabId: number, deltaX: number, deltaY: number, x = 400, y = 300): Promise<void> {
  await dispatchMouseEvent(tabId, 'mouseWheel', x, y, {deltaX, deltaY})
}

/**
 * Type text into current focused element
 */
export async function typeText(tabId: number, text: string): Promise<void> {
  await insertText(tabId, text)
}

/**
 * Press keyboard key
 */
export async function pressKey(tabId: number, key: string): Promise<void> {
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
  await dispatchKeyEvent(tabId, 'keyDown', info)
  await dispatchKeyEvent(tabId, 'keyUp', info)
}

/**
 * Focus on element
 */
export async function focusElement(tabId: number, selector: string): Promise<void> {
  const expression = `document.querySelector(${JSON.stringify(selector)})?.focus()`
  await evaluateScript(tabId, expression)
}

/**
 * Clear input field
 */
export async function clearElement(tabId: number, selector: string): Promise<void> {
  const expression = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
    })()
  `
  await evaluateScript(tabId, expression)
}

/**
 * Select option in dropdown
 */
export async function selectOption(tabId: number, selector: string, value: string): Promise<void> {
  const expression = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el) { el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('change', { bubbles: true })); }
    })()
  `
  await evaluateScript(tabId, expression)
}

/**
 * Get text content of element
 */
export async function getElementText(tabId: number, selector: string): Promise<string> {
  const expression = `document.querySelector(${JSON.stringify(selector)})?.innerText`
  return await evaluateScript(tabId, expression)
}

/**
 * Get attribute value of element
 */
export async function getElementAttribute(tabId: number, selector: string, attribute: string): Promise<string | null> {
  const expression = `document.querySelector(${JSON.stringify(selector)})?.getAttribute(${JSON.stringify(attribute)})`
  return await evaluateScript(tabId, expression)
}

/**
 * Wait for element to appear
 */
export async function waitForElement(tabId: number, selector: string, timeout = 10000): Promise<void> {
  const startTime = Date.now()
  while (Date.now() - startTime < timeout) {
    const expression = `!!document.querySelector(${JSON.stringify(selector)})`
    const found = await evaluateScript(tabId, expression)
    if (found) return

    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timeout waiting for: ${selector}`)
}

/**
 * Drag and drop from source element to target element
 */
export async function dragDrop(tabId: number, sourceSelector: string, targetSelector: string): Promise<void> {
  const source = await getElementCenter(tabId, sourceSelector)
  const target = await getElementCenter(tabId, targetSelector)

  if (!source) throw new Error(`Source not found: ${sourceSelector}`)
  if (!target) throw new Error(`Target not found: ${targetSelector}`)

  await dispatchMouseEvent(tabId, 'mousePressed', source.x, source.y, {button: 'left'})
  await dispatchMouseEvent(tabId, 'mouseMoved', target.x, target.y)
  await dispatchMouseEvent(tabId, 'mouseReleased', target.x, target.y, {button: 'left'})
}

// ==================== Legacy Functions for Compatibility ====================

/**
 * Get current page info (URL, title, HTML) - Legacy function
 */
export async function getPageInfo(): Promise<PageInfo> {
  const tabId = await getActiveTabId()
  await attachDebugger(tabId)
  const html = await getHTML(tabId)
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})

  return {
    url: tab?.url || '',
    title: tab?.title || '',
    html: html || ''
  }
}
