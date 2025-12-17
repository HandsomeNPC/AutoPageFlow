# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AutoPageFlow is a Chrome browser extension that provides intelligent web automation through AI. It uses OpenAI's GPT
models to understand web pages and perform automated tasks based on natural language descriptions. The extension
features a sidebar interface and supports Chinese language input.

## Development Commands

```bash
# Start development server with hot reload
npm run dev

# Build production version of the extension
npm run build

# Install dependencies
npm install

# Type checking
vue-tsc --noEmit
```

## Architecture Overview

### Core Components

- **`src/agent/index.ts`**: Main BrowserAgent class that orchestrates the conversation with AI and manages task
  execution
- **`src/agent/cdp.ts`**: Chrome DevTools Protocol executor that directly controls browser tabs via `chrome.debugger`
  API
- **`src/agent/model.ts`**: AI model client that communicates with OpenAI-compatible APIs and parses responses
- **`src/agent/actions.ts`**: Action parsing and normalization system supporting both XML and function call formats
- **`src/config/prompts.ts`**: Chinese language system prompts defining available actions and execution rules

### Extension Structure

The project uses Chrome Extension Manifest V3 with:

- **Sidebar Interface**: Vue 3 application for user interaction
- **Service Worker**: Extension background script for lifecycle management
- **Direct CDP Access**: Uses `chrome.debugger` API from sidebar context for browser automation

### Key Patterns

1. **Event-Driven Architecture**: Agent uses callback system for UI updates during task execution
2. **Command Pattern**: All browser actions follow `do(action="...")` format with consistent parameter structure
3. **Parser Chain**: Multiple parsing strategies for AI responses with graceful fallbacks
4. **Human-in-the-Loop**: Built-in confirmation dialogs and manual intervention support

## Chrome Extension Development

### Extension Files

- `manifest.json`: Extension manifest with permissions (debugger, tabs, sidePanel, activeTab, all_urls)
- `service-worker.js`: Background service worker for extension lifecycle
- `dist/`: Build output directory containing compiled Vue app and copied extension files

### Build Process

Vite automatically copies `manifest.json` and `service-worker.js` to `dist` directory during build. The Vue app is
compiled to modern ES modules.

### Debugging

- Load unpacked extension from `dist` directory in Chrome developer mode
- Check console logs in both the sidebar and service worker contexts
- Use Chrome DevTools to inspect the sidebar interface

## Browser Automation System

### Action Categories

- **Navigation**: Navigate, Back, Forward, Refresh, NewTab
- **User Input**: Click, Type, KeyPress, Hover, DoubleClick, RightClick
- **Form Handling**: Focus, Clear, SelectOption
- **Data Extraction**: GetHTML, GetText, GetAttribute, ExecuteScript
- **Control Flow**: Wait, WaitForElement, WaitForNavigation
- **Tab Management**: SwitchTab, CloseTab

### Execution Flow

1. User inputs task description in Chinese
2. AI model analyzes current page state and determines action sequence
3. Actions are parsed and executed one by one via CDP
4. UI provides real-time feedback on execution progress
5. Results are displayed back to user

## Technology Stack

- **Frontend**: Vue 3 with Composition API and `<script setup>` syntax
- **Language**: TypeScript 5.9.3 with strict typing
- **Build Tool**: Vite 7.2.4 with Vue plugin
- **Chrome APIs**: debugger, tabs, sidePanel, runtime
- **AI Integration**: OpenAI-compatible API client

## Important Notes

- The extension requires Chinese language input for optimal performance
- All system prompts and action definitions are in Chinese
- Direct CDP access avoids content script limitations but requires debugger permission
- The agent maintains conversation history for context-aware automation
- Error handling includes fallback mechanisms for different AI response formats
