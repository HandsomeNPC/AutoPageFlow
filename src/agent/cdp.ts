/**
 * CDP Utility Functions - Chrome DevTools Protocol utilities
 * All functions are standalone utilities, no classes or instances
 */

/**
 * Send CDP command to specific tab with automatic attach/detach
 * Each command attaches debugger before sending and detaches after completion
 */
export async function sendCommand(tabId: number, method: string, params: Record<string, any> = {}): Promise<any> {
  await chrome.debugger.attach({tabId}, '1.3')
  const result = await chrome.debugger.sendCommand({tabId}, method, params)
  chrome.debugger.detach({tabId}).catch(() => {
  }) // Ignore detach errors
  return result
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
 * Query all tabs in the browser using Chrome tabs API
 * Returns native Chrome Tab[] array
 */
export async function queryTabs(queryInfo?: chrome.tabs.QueryInfo): Promise<chrome.tabs.Tab[]> {
  return await chrome.tabs.query(queryInfo || {})
}

/**
 * Get current active tab information
 * Convenience function that returns only the active tab
 */
export async function getCurrentTab(): Promise<chrome.tabs.Tab> {
  const tabs = await chrome.tabs.query({active: true, currentWindow: true})
  if (!tabs[0]) throw new Error('No active tab found')
  return tabs[0]
}

/**
 * Get all tabs with formatted information for logging
 * Returns human-readable tab information
 */
export async function getTabInfoList(): Promise<string> {
  const tabs = await queryTabs()

  let result = `Found ${tabs.length} tabs:\n`
  tabs.forEach((tab, index) => {
    const active = tab.active ? ' [ACTIVE]' : ''
    result += `${index + 1}. ${tab.title || 'Untitled'}${active}\n`
    result += `   URL: ${tab.url || 'N/A'}\n`
    result += `   ID: ${tab.id}\n`
    result += `   Window: ${tab.windowId}\n\n`
  })

  return result
}
