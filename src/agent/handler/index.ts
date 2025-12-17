/**
 * Base interface for all action handlers
 */
export interface ActionHandler {
    /**
     * The name of the action this handler handles
     */
    readonly name: string

    /**
     * Validate the action parameters
     * @param action The action object to validate
     * @returns true if valid, or error message string if invalid
     */
    validate?(action: Record<string, any>): true | string

    /**
     * Execute the action
     * @param tabId The ID of the tab to execute the action on
     * @param action The action object with parameters
     * @param context Optional context information
     * @returns Promise resolving to action result
     */
    execute(tabId: number, action: Record<string, any>, context?: any): Promise<ActionResult>
}

/**
 * Tab information interface
 */
export interface TabInfo {
    id: number
    url: string
    title: string
    active: boolean
    windowId: number
}

/**
 * Action result interface
 */
export interface ActionResult {
    success: boolean
    shouldFinish: boolean
    message?: string
    data?: any
}

/**
 * Handler registry class for managing action handlers
 */
export class HandlerRegistry {
    private handlers = new Map<string, ActionHandler>()

    /**
     * Register a new action handler
     */
    register(handler: ActionHandler): void {
        this.handlers.set(handler.name.toLowerCase(), handler)
    }

    /**
     * Get a handler by name
     */
    get(name: string): ActionHandler | undefined {
        return this.handlers.get(name.toLowerCase())
    }

    /**
     * Get all registered handler names
     */
    getNames(): string[] {
        return Array.from(this.handlers.keys())
    }

    /**
     * Check if a handler exists
     */
    has(name: string): boolean {
        return this.handlers.has(name.toLowerCase())
    }

    /**
     * Unregister a handler
     */
    unregister(name: string): boolean {
        return this.handlers.delete(name.toLowerCase())
    }
}

// Global handler registry instance
export const handlerRegistry = new HandlerRegistry()

// Re-export TabInfo interface for backward compatibility
export type {TabInfo} from './chrome-api'
