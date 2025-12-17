/**
 * Action functions
 */
import {closeTab, getTabHTML, navigateToUrl, newTab, switchToTab} from './handler/tab'
import {clickElement, inputText} from './handler/interaction'

/**
 * Execute an action from action string
 * @param actionString - The action string in format: do(action="ActionName", param1="value1", param2="value2")
 * @returns Result message string
 */
export function doAction(actionString: string): string {
    try {
        // Parse the action string
        const {action, params} = parseActionString(actionString)

        // Execute the corresponding action based on action name and return result message
        switch (action) {
            // Tab operations
            case 'Tab_New':
                const newTabId = newTab(params.url)
                return `新建标签页成功，标签页ID: ${newTabId}`

            case 'Tab_Navigate':
                if (!params.tabId) throw new Error('tabId is required for Tab_Navigate')
                if (!params.url) throw new Error('url is required for Tab_Navigate')
                navigateToUrl(parseInt(params.tabId), params.url)
                return `标签页 ${params.tabId} 成功导航到: ${params.url}`

            case 'Tab_Close':
                if (!params.tabId) throw new Error('tabId is required for Tab_Close')
                closeTab(parseInt(params.tabId))
                return `成功关闭标签页 ${params.tabId}`

            case 'Tab_Switch':
                if (!params.tabId) throw new Error('tabId is required for Tab_Switch')
                switchToTab(parseInt(params.tabId))
                return `成功切换到标签页 ${params.tabId}`

            case 'Tab_GetHTML':
                if (!params.tabId) throw new Error('tabId is required for Tab_GetHTML')
                const html = getTabHTML(parseInt(params.tabId))
                return `获取到标签页 ${params.tabId} 的HTML内容，长度: ${html.length} 字符`

            // Interaction operations
            case 'Interaction_Click':
                if (!params.tabId) throw new Error('tabId is required for Interaction_Click')
                if (!params.element) throw new Error('element is required for Interaction_Click')
                clickElement(parseInt(params.tabId), params.element)
                return `成功点击元素: ${params.element}`

            case 'Interaction_InputText':
                if (!params.tabId) throw new Error('tabId is required for Interaction_InputText')
                if (!params.element) throw new Error('element is required for Interaction_InputText')
                if (!params.text) throw new Error('text is required for Interaction_InputText')
                inputText(parseInt(params.tabId), params.element, params.text)
                return `成功在元素 ${params.element} 中输入文本: "${params.text}"`

            // Finish operation
            case 'Finish':
                return `任务完成: ${params.message || '任务已完成'}`

            default:
                throw new Error(`Unknown action: ${action}`)
        }

    } catch (error) {
        console.error('Action execution failed:', error)
        throw error
    }
}

/**
 * Parse action string to extract action name and parameters
 * @param actionString - The action string in format: do(action="ActionName", param1="value1", ...)
 * @returns Object with action name and parameters
 */
function parseActionString(actionString: string): { action: string; params: Record<string, string> } {
    // Extract the action content from do(action="...")
    const match = actionString.match(/do\(action="([^"]*)",?\s*(.*)\)/)
    if (!match) {
        throw new Error('Invalid action format')
    }

    const action = match[1]
    const paramString = match[2] || ''

    // Parse parameters
    const params: Record<string, string> = {}
    if (paramString.trim()) {
        // Find all parameter pairs like param="value"
        const paramMatches = paramString.matchAll(/(\w+)\s*=\s*"([^"]*)"/g)
        for (const paramMatch of paramMatches) {
            params[paramMatch[1]] = paramMatch[2]
        }
    }

    return {action, params}
}
