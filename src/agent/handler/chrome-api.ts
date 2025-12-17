/**
 * Chrome API utilities for browser automation
 * Provides functions for interacting with Chrome tabs and executing scripts
 */

export interface TabInfo {
    id: number
    url: string
    title: string
    active: boolean
    windowId: number
}

/**
 * Wait for a specified amount of time
 */
export async function wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Execute JavaScript code in a tab
 */
export async function executeScript<T = any>(
    tabId: number,
    script: string | (() => T),
    runAt?: 'document_idle' | 'document_start' | 'document_end'
): Promise<T> {
    try {
        let func: () => T

        if (typeof script === 'string') {
            // Create function from string more safely
            func = new Function('return ' + script) as () => T
        } else {
            func = script
        }

        const result = await chrome.scripting.executeScript({
            target: {tabId},
            func: func,
            world: 'ISOLATED',
            runAt: runAt || 'document_idle'
        })

        return result[0]?.result
    } catch (error) {
        throw new Error(`Failed to execute script in tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Insert CSS into a tab
 */
export async function insertCSS(tabId: number, css: string): Promise<void> {
    try {
        await chrome.scripting.insertCSS({
            target: {tabId},
            css: css
        })
    } catch (error) {
        throw new Error(`Failed to insert CSS in tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Get all tabs
 */
export async function getAllTabs(): Promise<TabInfo[]> {
    try {
        const tabs = await chrome.tabs.query({})
        return tabs.map(tab => ({
            id: tab.id!,
            url: tab.url || '',
            title: tab.title || '',
            active: tab.active,
            windowId: tab.windowId
        }))
    } catch (error) {
        throw new Error(`Failed to get tabs: ${(error as Error).message}`)
    }
}

/**
 * Get current active tab
 */
export async function getActiveTab(): Promise<TabInfo | null> {
    try {
        const tabs = await chrome.tabs.query({active: true, currentWindow: true})
        if (tabs.length === 0) return null

        const tab = tabs[0]
        return {
            id: tab.id!,
            url: tab.url || '',
            title: tab.title || '',
            active: tab.active,
            windowId: tab.windowId
        }
    } catch (error) {
        throw new Error(`Failed to get active tab: ${(error as Error).message}`)
    }
}

/**
 * Navigate to a URL
 */
export async function navigateToUrl(tabId: number, url: string): Promise<void> {
    try {
        await chrome.tabs.update(tabId, {url})
        // Wait a bit for navigation to start
        await wait(500)
    } catch (error) {
        throw new Error(`Failed to navigate tab ${tabId} to ${url}: ${(error as Error).message}`)
    }
}

/**
 * Switch to a tab
 */
export async function switchToTab(tabId: number): Promise<void> {
    try {
        await chrome.tabs.update(tabId, {active: true})
        await chrome.windows.update((await chrome.tabs.get(tabId)).windowId, {focused: true})
    } catch (error) {
        throw new Error(`Failed to switch to tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Create a new tab
 */
export async function createNewTab(url?: string): Promise<number> {
    try {
        const tab = await chrome.tabs.create({url})
        return tab.id!
    } catch (error) {
        throw new Error(`Failed to create new tab: ${(error as Error).message}`)
    }
}

/**
 * Close a tab
 */
export async function closeTab(tabId: number): Promise<void> {
    try {
        await chrome.tabs.remove(tabId)
    } catch (error) {
        throw new Error(`Failed to close tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Reload a tab
 */
export async function reloadTab(tabId: number): Promise<void> {
    try {
        await chrome.tabs.reload(tabId)
    } catch (error) {
        throw new Error(`Failed to reload tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Go back in tab history
 */
export async function goBack(tabId: number): Promise<void> {
    try {
        await chrome.tabs.goBack(tabId)
    } catch (error) {
        throw new Error(`Failed to go back in tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Go forward in tab history
 */
export async function goForward(tabId: number): Promise<void> {
    try {
        await chrome.tabs.goForward(tabId)
    } catch (error) {
        throw new Error(`Failed to go forward in tab ${tabId}: ${(error as Error).message}`)
    }
}

/**
 * Wait for element to appear in the page
 */
export async function waitForElement(
    tabId: number,
    selector: string,
    timeout = 5000
): Promise<boolean> {
    const startTime = Date.now()

    while (Date.now() - startTime < timeout) {
        try {
            const exists = await executeScript(tabId, () => {
                const selector = arguments[0]
                return document.querySelector(selector) !== null
            }, selector)

            if (exists) {
                return true
            }
        } catch (error) {
            // Ignore errors during checking
        }

        await wait(100)
    }

    return false
}

/**
 * Get element selector helper functions
 */
export function createSelectorHelpers() {
    return `
        window.AutoPageFlow = window.AutoPageFlow || {};

        // Enhanced selector finding with multiple strategies
        window.AutoPageFlow.findElement = function(selector, text) {
            if (text) {
                // Try to find element containing specific text
                const elements = document.querySelectorAll(selector);
                for (let el of elements) {
                    if (el.textContent && el.textContent.includes(text)) {
                        return el;
                    }
                }
                // Fallback to XPath for text search
                const xpath = \`//\${selector.replace(/(^#|^.)/, '')}[contains(text(), \`\${text}\`)]\`;
                const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
                return result.singleNodeValue;
            }
            return document.querySelector(selector);
        };

        // Scroll element into view
        window.AutoPageFlow.scrollIntoView = function(element) {
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        };

        // Get element's clickable position
        window.AutoPageFlow.getElementCenter = function(element) {
            const rect = element.getBoundingClientRect();
            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };
        };
    `
}
