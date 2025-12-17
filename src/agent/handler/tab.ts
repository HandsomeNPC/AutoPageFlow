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
 * @param params - 参数对象
 * @param params.url - 要导航的URL（可选）
 * @returns 操作结果消息
 */
export async function newTab(params: { url?: string }): Promise<string> {
    try {
        const tab = await chrome.tabs.create({
            url: params.url || undefined,
            active: true
        })
        return `新建标签页成功，标签页ID: ${tab.id}`
    } catch (error) {
        console.error('Failed to create new tab:', error)
        throw error
    }
}

/**
 * Tab_Navigate: 在指定标签页导航到URL
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @param params.url - 要导航的URL
 * @returns 操作结果消息
 */
export async function navigateToUrl(params: { tabId: string; url: string }): Promise<string> {
    try {
        await chrome.tabs.update(parseInt(params.tabId), {url: params.url})
        return `标签页 ${params.tabId} 成功导航到: ${params.url}`
    } catch (error) {
        console.error(`Failed to navigate tab ${params.tabId} to ${params.url}:`, error)
        throw error
    }
}

/**
 * Tab_Close: 关闭指定标签页
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @returns 操作结果消息
 */
export async function closeTab(params: { tabId: string }): Promise<string> {
    try {
        await chrome.tabs.remove(parseInt(params.tabId))
        return `成功关闭标签页 ${params.tabId}`
    } catch (error) {
        console.error(`Failed to close tab ${params.tabId}:`, error)
        throw error
    }
}

/**
 * Tab_Switch: 切换到指定标签页
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @returns 操作结果消息
 */
export async function switchToTab(params: { tabId: string }): Promise<string> {
    try {
        // 先激活标签页
        await chrome.tabs.update(parseInt(params.tabId), {active: true})

        // 然后切换到该标签页所在的窗口
        const tab = await chrome.tabs.get(parseInt(params.tabId))
        if (tab.windowId) {
            await chrome.windows.update(tab.windowId, {focused: true})
        }
        return `成功切换到标签页 ${params.tabId}`
    } catch (error) {
        console.error(`Failed to switch to tab ${params.tabId}:`, error)
        throw error
    }
}

/**
 * Tab_GetHTML: 获取指定标签页的HTML内容
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @returns 操作结果消息
 */
export async function getTabHTML(params: { tabId: string }): Promise<string> {
    try {
        // 使用脚本执行来获取HTML
        const results = await chrome.scripting.executeScript({
            target: {tabId: parseInt(params.tabId)},
            func: () => {
                return document.documentElement.outerHTML
            }
        })

        if (results && results.length > 0) {
            const html = results[0].result as string
            return `获取到标签页 ${params.tabId} 的HTML内容，长度: ${html.length} 字符`
        } else {
            throw new Error('No result returned from script execution')
        }
    } catch (error) {
        console.error(`Failed to get HTML from tab ${params.tabId}:`, error)
        throw error
    }
}

