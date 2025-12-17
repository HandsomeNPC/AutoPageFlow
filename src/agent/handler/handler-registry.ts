/**
 * Handler Registry
 * Manages registration and retrieval of action handlers
 */

import type {ActionHandler} from './base-handler'
import {BackHandler, ForwardHandler, NavigateHandler, RefreshHandler} from './navigation-handler'
import {TabHandler} from './tab-handler'

// Note: Control handlers are temporarily disabled
// import {WaitHandler, ScreenshotHandler} from './control-handler'

export class HandlerRegistry {
    private handlers = new Map<string, ActionHandler>()

    constructor() {
        this.registerDefaultHandlers()
    }

    /**
     * Register a new handler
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
     * Get all handlers
     */
    getAll(): ActionHandler[] {
        return Array.from(this.handlers.values())
    }

    /**
     * Get handler names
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
     * Register all default handlers
     */
    private registerDefaultHandlers(): void {
        // Navigation handlers - updated for new system
        this.register(new NavigateHandler())
        this.register(new BackHandler())
        this.register(new ForwardHandler())
        this.register(new RefreshHandler())
        this.register(new TabHandler())

        // Note: Control handlers are temporarily disabled
        // this.register(new WaitHandler())
        // this.register(new ScreenshotHandler())

        // Note: The following handlers are temporarily disabled
        // as they need to be updated to work with the new CDP utility functions:
        // - ClickHandler, DoubleClickHandler, RightClickHandler, HoverHandler
        // - TypeHandler, KeyPressHandler, ScrollHandler, FocusHandler, ClearHandler
        // - SelectOptionHandler, GetHTMLHandler, GetTextHandler, GetAttributeHandler
        // - ExecuteScriptHandler, GetPageInfoHandler
        // - WaitForElementHandler, WaitForNavigationHandler
    }

    /**
     * Get handler information for documentation
     */
    getHandlerInfo(): Array<{
        name: string
        description: string
        schema?: Record<string, any>
    }> {
        return this.getAll().map(handler => ({
            name: handler.name,
            description: handler.description,
            schema: handler.getSchema?.()
        }))
    }
}

// Global handler registry instance
export const handlerRegistry = new HandlerRegistry()
