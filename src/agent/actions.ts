/**
 * Action functions
 */
import {closeTab, getTabHTML, navigateToUrl, newTab, switchToTab} from './handler/tab'
import {clickElement, inputText} from './handler/interaction'
import {finish} from './handler/system'

// Chat step result interface
export interface ChatStepResult {
    finished: boolean
    message: string
}

// Define action handler type
type ActionHandler = (params: Record<string, string>) => Promise<string>

// Action handlers object (static readonly)
const ACTION_HANDLERS: Record<string, ActionHandler> = {
    // Tab operations
    'Tab_New': newTab,
    'Tab_Navigate': navigateToUrl,
    'Tab_Close': closeTab,
    'Tab_Switch': switchToTab,
    'Tab_GetHTML': getTabHTML,

    // Interaction operations
    'Interaction_Click': clickElement,
    'Interaction_InputText': inputText,

    // System operations
    'Finish': finish
} as const

/**
 * Execute an action from action string
 * @param actionString - The action string in format: do(action="ActionName", param1="value1", param2="value2")
 * @returns Chat step result with finished status and message
 */
export async function doAction(actionString: string): Promise<ChatStepResult> {
    try {
        // Parse the action string
        const {action, params} = parseActionString(actionString)

        // Get the action handler from static object
        const handler = ACTION_HANDLERS[action]
        if (!handler) {
            throw new Error(`Unknown action: ${action}`)
        }

        // Execute the action
        const resultMessage = await handler(params)

        // Check if the action is Finish or should finish
        const finished = action === 'Finish'

        return {
            finished,
            message: resultMessage
        }

    } catch (error) {
        console.error('Action execution failed:', error)
        return {
            finished: true,
            message: `执行操作失败: ${(error as Error).message}`
        }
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
