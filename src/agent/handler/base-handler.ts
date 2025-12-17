/**
 * Base Handler Interface
 * Common interface for all action handlers
 */

import type {ActionResult} from '../types'
import type {CDPExecutor} from '../cdp'

export interface ActionHandler {
    readonly name: string
    readonly description: string

    /**
     * Execute the action with given parameters
     */
    execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult>

    /**
     * Validate action parameters
     */
    validate?(params: Record<string, any>): boolean | string

    /**
     * Get parameter schema for validation
     */
    getSchema?(): Record<string, any>
}

export abstract class BaseActionHandler implements ActionHandler {
    abstract readonly name: string
    abstract readonly description: string

    abstract execute(cdp: CDPExecutor, params: Record<string, any>): Promise<ActionResult>

    validate(params: Record<string, any>): boolean | string {
        return true // Default implementation allows all parameters
    }

    getSchema(): Record<string, any> {
        return {} // Default implementation has no schema
    }

    /**
     * Helper method to create success result
     */
    protected success(message?: string): ActionResult {
        return {
            success: true,
            finished: false,
            message: message || `${this.name} executed successfully`
        }
    }

    /**
     * Helper method to create failure result
     */
    protected failure(message: string): ActionResult {
        return {
            success: false,
            finished: false,
            message: `${this.name} failed: ${message}`
        }
    }

    /**
     * Helper method to create finish result
     */
    protected finish(message: string): ActionResult {
        return {
            success: true,
            finished: true,
            message
        }
    }
}
