/**
 * Handler registry - registers all action handlers
 */

import {handlerRegistry} from './index'

// Import all handler classes
import {NavigateHandler} from './navigation-handler'
import {BackHandler, ForwardHandler, RefreshHandler} from './browser-control-handler'
import {TabHandler} from './tab-handler'
import {ClickHandler, DoubleClickHandler, HoverHandler, RightClickHandler} from './interaction-handler'
import {ClearHandler, FocusHandler, KeyPressHandler, SelectOptionHandler, TypeHandler} from './input-handler'
import {ScrollHandler} from './scroll-handler'
import {ExecuteScriptHandler, GetAttributeHandler, GetHTMLHandler, GetTextHandler} from './data-handler'
import {WaitForElementHandler, WaitHandler} from './utility-handler'

/**
 * Register all handlers with the registry
 */
export function registerAllHandlers(): void {
    // Navigation handlers
    handlerRegistry.register(new NavigateHandler())

    // Browser control handlers
    handlerRegistry.register(new BackHandler())
    handlerRegistry.register(new ForwardHandler())
    handlerRegistry.register(new RefreshHandler())

    // Tab management
    handlerRegistry.register(new TabHandler())

    // Interaction handlers
    handlerRegistry.register(new ClickHandler())
    handlerRegistry.register(new HoverHandler())
    handlerRegistry.register(new DoubleClickHandler())
    handlerRegistry.register(new RightClickHandler())

    // Input handlers
    handlerRegistry.register(new TypeHandler())
    handlerRegistry.register(new KeyPressHandler())
    handlerRegistry.register(new FocusHandler())
    handlerRegistry.register(new ClearHandler())
    handlerRegistry.register(new SelectOptionHandler())

    // Scroll handler
    handlerRegistry.register(new ScrollHandler())

    // Data extraction handlers
    handlerRegistry.register(new GetHTMLHandler())
    handlerRegistry.register(new GetTextHandler())
    handlerRegistry.register(new GetAttributeHandler())
    handlerRegistry.register(new ExecuteScriptHandler())

    // Utility handlers
    handlerRegistry.register(new WaitHandler())
    handlerRegistry.register(new WaitForElementHandler())
}

// Auto-register all handlers when this module is imported
registerAllHandlers()
