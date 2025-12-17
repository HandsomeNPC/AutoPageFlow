/**
 * Interaction_Click: 点击指定元素
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @param params.element - 元素选择器
 * @returns 操作结果消息
 */
export async function clickElement(params: { tabId?: string; element?: string }): Promise<string> {
    const missingParams = []
    if (!params.tabId) missingParams.push('tabId')
    if (!params.element) missingParams.push('element')

    if (missingParams.length > 0) {
        return `错误：Interaction_Click 操作缺少必要参数：${missingParams.join(', ')}。请提供完整的参数：tabId（标签页ID）和 element（要点击的元素选择器）`
    }

    try {
        const results = await chrome.scripting.executeScript({
            target: {tabId: parseInt(params.tabId!)},
            func: (selector: string) => {
                try {
                    // 查找元素
                    const el = document.querySelector(selector) as HTMLElement
                    if (!el) {
                        // 提供调试信息：查找相似的元素
                        const allLinks = Array.from(document.querySelectorAll('a'))
                        const similarElements = allLinks.slice(0, 10)
                            .map((a, index) => {
                                const text = a.textContent?.trim().substring(0, 30) || ''
                                const href = a.getAttribute('href') || ''
                                return `${index + 1}. a[href="${href}"] - Text: "${text}"`
                            })
                            .join('\n')
                        return {
                            success: false,
                            error: `Element not found: ${selector}\n页面中的链接元素示例:\n${similarElements}`,
                            totalLinks: allLinks.length
                        }
                    }

                    // 检查元素是否可见和可点击
                    const rect = el.getBoundingClientRect()
                    const isVisible = rect.width > 0 && rect.height > 0
                    const style = window.getComputedStyle(el)
                    const isClickable = style.pointerEvents !== 'none' && style.display !== 'none'

                    // 立即点击
                    el.click()

                    return {
                        success: true,
                        elementInfo: {
                            tagName: el.tagName,
                            text: el.textContent?.trim().substring(0, 50) || '',
                            href: (el as HTMLAnchorElement).href || '',
                            className: el.className || '',
                            visible: isVisible,
                            clickable: isClickable
                        }
                    }
                } catch (error) {
                    return {
                        success: false,
                        error: `Script execution error: ${error.message}`
                    }
                }
            },
            args: [params.element]
        })

        if (results && results.length > 0 && results[0].result) {
            const result = results[0].result as any
            if (result.success) {
                return `成功点击元素: ${params.element} (${result.elementInfo.tagName}: "${result.elementInfo.text}")`
            } else {
                return `点击元素失败: ${params.element} - ${result.error}`
            }
        } else {
            return `点击元素失败: ${params.element} - 脚本执行未返回结果，可能是权限问题或脚本错误`
        }
    } catch (error) {
        console.error(`Failed to click element ${params.element} in tab ${params.tabId}:`, error)
        return `点击元素失败: ${params.element} - ${(error as Error).message}`
    }
}

/**
 * Interaction_InputText: 在指定元素中输入文本
 * @param params - 参数对象
 * @param params.tabId - 标签页ID
 * @param params.element - 元素选择器
 * @param params.text - 要输入的文本
 * @returns 操作结果消息
 */
export async function inputText(params: { tabId?: string; element?: string; text?: string }): Promise<string> {
    const missingParams = []
    if (!params.tabId) missingParams.push('tabId')
    if (!params.element) missingParams.push('element')
    if (!params.text) missingParams.push('text')

    if (missingParams.length > 0) {
        return `错误：Interaction_InputText 操作缺少必要参数：${missingParams.join(', ')}。请提供完整的参数：tabId（标签页ID）、element（元素选择器）和 text（要输入的文本）`
    }

    try {
        await chrome.scripting.executeScript({
            target: {tabId: parseInt(params.tabId!)},
            func: (selector: string, textContent: string) => {
                const el = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement
                if (!el) {
                    throw new Error(`Element not found: ${selector}`)
                }

                // 聚焦元素
                el.focus()

                // 清空现有内容
                el.value = ''

                // 输入新文本
                el.value = textContent

                // 触发输入事件
                el.dispatchEvent(new Event('input', {bubbles: true}))
                el.dispatchEvent(new Event('change', {bubbles: true}))
            },
            args: [params.element, params.text]
        })
        return `成功在元素 ${params.element} 中输入文本: "${params.text}"`
    } catch (error) {
        console.error(`Failed to input text in element ${params.element} in tab ${params.tabId}:`, error)
        throw error
    }
}
