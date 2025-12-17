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
 * 创建新标签页
 */
export async function createNewTab(url?: string): Promise<number> {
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
 * 导航到指定URL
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
 * 切换到指定标签页
 */
export async function switchToTabById(tabId: number): Promise<void> {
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
