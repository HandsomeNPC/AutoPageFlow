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

// ==================== Legacy Functions for Compatibility ====================

/**
 * Get current page info (URL, title, HTML) - Legacy function
 */
export async function getPageInfo(): Promise<PageInfo> {
  const tabId = await getActiveTabId()
  await attachDebugger(tabId)
  const html = await evaluateScript(tabId, 'document.documentElement.outerHTML')
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})

  return {
    url: tab?.url || '',
    title: tab?.title || '',
    html: html || ''
  }
}