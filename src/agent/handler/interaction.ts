/**
 * Interaction_Click: 点击指定元素
 */
export async function clickElement(tabId: number, element: string): Promise<void> {
    try {
        await chrome.scripting.executeScript({
            target: {tabId},
            func: (selector: string) => {
                const el = document.querySelector(selector) as HTMLElement
                if (!el) {
                    throw new Error(`Element not found: ${selector}`)
                }
                el.click()
            },
            args: [element]
        })
    } catch (error) {
        console.error(`Failed to click element ${element} in tab ${tabId}:`, error)
        throw error
    }
}

/**
 * Interaction_InputText: 在指定元素中输入文本
 */
export async function inputText(tabId: number, element: string, text: string): Promise<void> {
    try {
        await chrome.scripting.executeScript({
            target: {tabId},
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
            args: [element, text]
        })
    } catch (error) {
        console.error(`Failed to input text in element ${element} in tab ${tabId}:`, error)
        throw error
    }
}
