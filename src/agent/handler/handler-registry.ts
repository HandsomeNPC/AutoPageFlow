/**
 * Handler Registry
 * Manages registration and retrieval of action handlers
 */

import type {ActionHandler} from './base-handler'
import {BackHandler, ForwardHandler, NavigateHandler, RefreshHandler} from './navigation-handler'
import {TabHandler} from './tab-handler'

import {
    ClearHandler,
    ClickHandler,
    DoubleClickHandler,
    FocusHandler,
    HoverHandler,
    KeyPressHandler,
    RightClickHandler,
    ScrollHandler,
    SelectOptionHandler,
    TypeHandler
} from './interaction-handler'

import {
    ExecuteScriptHandler,
    GetAttributeHandler,
    GetHTMLHandler,
    GetPageInfoHandler,
    GetTextHandler
} from './data-handler'

import {ScreenshotHandler, WaitForElementHandler, WaitForNavigationHandler, WaitHandler} from './control-handler'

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
        // Navigation handlers
        this.register(new NavigateHandler())
        this.register(new BackHandler())
        this.register(new ForwardHandler())
        this.register(new RefreshHandler())
        this.register(new TabHandler())

        // Interaction handlers
        this.register(new ClickHandler())
        this.register(new DoubleClickHandler())
        this.register(new RightClickHandler())
        this.register(new HoverHandler())
        this.register(new TypeHandler())
        this.register(new KeyPressHandler())
        this.register(new ScrollHandler())
        this.register(new FocusHandler())
        this.register(new ClearHandler())
        this.register(new SelectOptionHandler())

        // Data handlers
        this.register(new GetHTMLHandler())
        this.register(new GetTextHandler())
        this.register(new GetAttributeHandler())
        this.register(new ExecuteScriptHandler())
        this.register(new GetPageInfoHandler())

        // Control handlers
        this.register(new WaitHandler())
        this.register(new WaitForElementHandler())
        this.register(new WaitForNavigationHandler())
        this.register(new ScreenshotHandler())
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
