import type {TabInfo} from './index'

/**
 * 获取所有标签页信息
 */
export async function getAllTabsInfo(): Promise<TabInfo[]> {
    try {
        // 直接使用 Chrome API 获取所有标签页
        const tabs = await chrome.tabs.query({})

        return tabs.map(tab => ({
            id: tab.id!,
            title: tab.title || 'Untitled',
            url: tab.url || '',
            active: tab.active,
            windowId: tab.windowId,
            index: tab.index
        }))
    } catch (error) {
        console.error('Failed to get all tabs:', error)
        return []
    }
}

/**
 * Tab_New: 创建新标签页
 */
export async function newTab(url?: string): Promise<number> {
    try {
        const tab = await chrome.tabs.create({
            url: url || undefined,
            active: true
        })
        return tab.id!
    } catch (error) {
        console.error('Failed to create new tab:', error)
        throw error
    }
}

/**
 * Tab_Navigate: 在指定标签页导航到URL
 */
export async function navigateToUrl(tabId: number, url: string): Promise<void> {
    try {
        await chrome.tabs.update(tabId, {url})
    } catch (error) {
        console.error(`Failed to navigate tab ${tabId} to ${url}:`, error)
        throw error
    }
}

/**
 * Tab_Close: 关闭指定标签页
 */
export async function closeTab(tabId: number): Promise<void> {
    try {
        await chrome.tabs.remove(tabId)
    } catch (error) {
        console.error(`Failed to close tab ${tabId}:`, error)
        throw error
    }
}

/**
 * Tab_Switch: 切换到指定标签页
 */
export async function switchToTab(tabId: number): Promise<void> {
    try {
        // 先激活标签页
        await chrome.tabs.update(tabId, {active: true})

        // 然后切换到该标签页所在的窗口
        const tab = await chrome.tabs.get(tabId)
        if (tab.windowId) {
            await chrome.windows.update(tab.windowId, {focused: true})
        }
    } catch (error) {
        console.error(`Failed to switch to tab ${tabId}:`, error)
        throw error
    }
}

/**
 * Tab_GetHTML: 获取指定标签页的HTML内容
 */
export async function getTabHTML(tabId: number): Promise<string> {
    try {
        // 使用脚本执行来获取HTML
        const results = await chrome.scripting.executeScript({
            target: {tabId},
            func: () => {
                return document.documentElement.outerHTML
            }
        })

        if (results && results.length > 0) {
            return results[0].result as string
        } else {
            throw new Error('No result returned from script execution')
        }
    } catch (error) {
        console.error(`Failed to get HTML from tab ${tabId}:`, error)
        throw error
    }
}

