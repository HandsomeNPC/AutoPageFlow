# Handler System

This directory contains the new modular handler system for browser automation actions. Each handler is responsible for a
specific type of browser operation.

## Architecture

The handler system follows the Strategy Pattern, where each action type has its own handler class that implements the
`ActionHandler` interface.

### Core Components

- **`index.ts`**: Defines the `ActionHandler` interface and `HandlerRegistry` class
- **`chrome-api.ts`**: Chrome API utilities for browser operations
- **`handler-registry.ts`**: Registers all available handlers

### Handler Categories

1. **Navigation** (`navigation-handler.ts`)
    - `Navigate` - Navigate to URLs

2. **Browser Control** (`browser-control-handler.ts`)
    - `Back` - Go back in browser history
    - `Forward` - Go forward in browser history
    - `Refresh` - Refresh the current page

3. **Tab Management** (`tab-handler.ts`)
    - `Tab` actions: NewTab, CloseTab, SwitchTab, GetTabs

4. **User Interaction** (`interaction-handler.ts`)
    - `Click` - Click elements
    - `Hover` - Hover over elements
    - `DoubleClick` - Double-click elements
    - `RightClick` - Right-click elements

5. **Input Handling** (`input-handler.ts`)
    - `Type` - Type text into input fields
    - `KeyPress` - Press keyboard keys
    - `Focus` - Focus on elements
    - `Clear` - Clear input fields
    - `SelectOption` - Select dropdown options

6. **Scrolling** (`scroll-handler.ts`)
    - `Scroll` - Scroll pages or elements

7. **Data Extraction** (`data-handler.ts`)
    - `GetHTML` - Get HTML content
    - `GetText` - Get text content
    - `GetAttribute` - Get element attributes
    - `ExecuteScript` - Execute JavaScript code

8. **Utilities** (`utility-handler.ts`)
    - `Wait` - Wait for specified duration
    - `WaitForElement` - Wait for elements to appear

## Usage

Handlers are automatically registered when the agent system is initialized. Each handler:

1. Implements the `ActionHandler` interface
2. Provides parameter validation via the `validate()` method
3. Executes the action via the `execute()` method
4. Returns standardized `ActionResult` objects

## Adding New Handlers

To add a new action handler:

1. Create a new file in this directory
2. Implement the `ActionHandler` interface
3. Add validation logic if needed
4. Implement the action execution logic
5. Register the handler in `handler-registry.ts`

Example:

```typescript
import type {ActionHandler, ActionResult} from './index'
import {executeScript} from './chrome-api'

export class MyCustomHandler implements ActionHandler {
    readonly name = 'MyCustomAction'

    validate(action: Record<string, any>): true | string {
        // Validation logic
        return true
    }

    async execute(tabId: number, action: Record<string, any>): Promise<ActionResult> {
        // Execution logic
        return {
            success: true,
            shouldFinish: false,
            message: 'Custom action executed successfully'
        }
    }
}
```

## Chrome API Usage

All handlers use Chrome Extension APIs (`chrome.tabs`, `chrome.scripting`) instead of Chrome DevTools Protocol. This
provides:

- Better Chrome Extension compatibility
- No need for debugger permissions
- More stable API surface
- Better error handling
