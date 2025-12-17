/**
 * Action parser and helper functions
 */

import type {ActionResult} from './types'

/**
 * Parse action string from model response
 */
export function parseAction(response: string): Record<string, any> {
    try {
        const trimmed = response.trim()

        // Handle Type action specially due to potential complex text content
        if (trimmed.startsWith('do(action="Type"')) {
            const textMatch = trimmed.match(/text="([^"]*)"/)
            const selectorMatch = trimmed.match(/selector="([^"]*)"/)
            return {
                _metadata: 'do',
                action: 'Type',
                text: textMatch ? textMatch[1] : '',
                ...(selectorMatch && {selector: selectorMatch[1]})
            }
        }

        // Handle finish action
        if (trimmed.startsWith('finish(')) {
            const messageMatch = trimmed.match(/message="([^"]*)"/)
            return {
                _metadata: 'finish',
                message: messageMatch ? messageMatch[1] : ''
            }
        }

        // Handle do actions
        if (trimmed.startsWith('do(')) {
            return parseDoAction(trimmed)
        }

        throw new Error(`Unknown action format: ${trimmed}`)
    } catch (e) {
        throw new Error(`Failed to parse action: ${e}`)
    }
}

/**
 * Parse do() action string
 */
function parseDoAction(actionStr: string): Record<string, any> {
    const result: Record<string, any> = {_metadata: 'do'}

    // Extract action name
    const actionMatch = actionStr.match(/action="([^"]*)"/)
    if (actionMatch) {
        result.action = actionMatch[1]
    }

    // Extract string parameters
    const stringParams = actionStr.matchAll(/(\w+)="([^"]*)"/g)
    for (const match of stringParams) {
        if (match[1] !== 'action') {
            result[match[1]] = match[2]
        }
    }

    // Extract number parameters
    const numberParams = actionStr.matchAll(/(\w+)=(\d+)/g)
    for (const match of numberParams) {
        result[match[1]] = parseInt(match[2], 10)
    }

    return result
}

/**
 * Create a 'do' action object
 */
export function doAction(params: Record<string, any>): Record<string, any> {
    return {_metadata: 'do', ...params}
}

/**
 * Create a 'finish' action object
 */
export function finishAction(message: string): Record<string, any> {
    return {_metadata: 'finish', message}
}

/**
 * Create success result
 */
export function successResult(message?: string, data?: any): ActionResult {
    return {success: true, shouldFinish: false, message, data}
}

/**
 * Create failure result
 */
export function failureResult(message: string): ActionResult {
    return {success: false, shouldFinish: false, message}
}

/**
 * Create finish result
 */
export function finishResult(message: string): ActionResult {
    return {success: true, shouldFinish: true, message}
}
