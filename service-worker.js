// 当前调试目标
let currentDebugTarget = null;

// 监听扩展图标点击事件，打开侧边栏
chrome.action.onClicked.addListener(async function (tab) {
    try {
        // 打开侧边栏
        await chrome.sidePanel.open({tabId: tab.id});
        console.log('Sidebar opened');
    } catch (error) {
        console.error('Error opening sidebar:', error);
    }
});

// 扩展安装时的初始化
chrome.runtime.onInstalled.addListener(function () {
    console.log('AutoPageFlow extension installed');
});

// 附加调试器到标签页
async function attachDebugger(tabId) {
    if (currentDebugTarget?.tabId === tabId) {
        return true;
    }
    try {
        await chrome.debugger.attach({tabId}, '1.3');
        currentDebugTarget = {tabId};
        console.log('Debugger attached to tab:', tabId);
        return true;
    } catch (error) {
        console.error('Failed to attach debugger:', error);
        return false;
    }
}

// 分离调试器
async function detachDebugger() {
    if (currentDebugTarget) {
        try {
            await chrome.debugger.detach(currentDebugTarget);
            console.log('Debugger detached');
        } catch (error) {
            console.error('Failed to detach debugger:', error);
        }
        currentDebugTarget = null;
    }
}

// 发送 CDP 命令
async function sendCDP(method, params = {}) {
    if (!currentDebugTarget) {
        throw new Error('No debugger attached');
    }
    return await chrome.debugger.sendCommand(currentDebugTarget, method, params);
}

// 获取元素坐标
async function getElementCenter(selector) {
    const result = await sendCDP('Runtime.evaluate', {
        expression: `
            (function() {
                const el = document.querySelector('${selector.replace(/'/g, "\\'")}')
                if (!el) return null;
                const rect = el.getBoundingClientRect();
                return {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2
                };
            })()
        `,
        returnByValue: true
    });
    return result.result?.value;
}

// 模拟鼠标点击
async function mouseClick(x, y, clickCount = 1, button = 'left') {
    await sendCDP('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x, y,
        button,
        clickCount
    });
    await sendCDP('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x, y,
        button,
        clickCount
    });
}

// CDP 命令处理器
const cdpHandlers = {
    async GET_PAGE_INFO() {
        const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
        if (!tab) throw new Error('No active tab');

        await attachDebugger(tab.id);

        // 获取 HTML
        const htmlResult = await sendCDP('Runtime.evaluate', {
            expression: 'document.documentElement.outerHTML',
            returnByValue: true
        });

        return {
            url: tab.url,
            title: tab.title,
            html: htmlResult.result?.value || ''
        };
    },

    async NAVIGATE({url}) {
        const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
        if (!tab) throw new Error('No active tab');

        await attachDebugger(tab.id);
        await sendCDP('Page.navigate', {url});

        // 等待页面加载
        await new Promise(resolve => setTimeout(resolve, 1000));
    },

    async CLICK({selector}) {
        const coords = await getElementCenter(selector);
        if (!coords) throw new Error(`Element not found: ${selector}`);
        await mouseClick(coords.x, coords.y);
    },

    async DOUBLE_CLICK({selector}) {
        const coords = await getElementCenter(selector);
        if (!coords) throw new Error(`Element not found: ${selector}`);
        await mouseClick(coords.x, coords.y, 2);
    },

    async RIGHT_CLICK({selector}) {
        const coords = await getElementCenter(selector);
        if (!coords) throw new Error(`Element not found: ${selector}`);
        await mouseClick(coords.x, coords.y, 1, 'right');
    },

    async HOVER({selector}) {
        const coords = await getElementCenter(selector);
        if (!coords) throw new Error(`Element not found: ${selector}`);
        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: coords.x,
            y: coords.y
        });
    },

    async TYPE({text}) {
        await sendCDP('Input.insertText', {text});
    },

    async KEY_PRESS({key}) {
        const keyMap = {
            'Enter': {key: 'Enter', code: 'Enter', keyCode: 13},
            'Tab': {key: 'Tab', code: 'Tab', keyCode: 9},
            'Escape': {key: 'Escape', code: 'Escape', keyCode: 27},
            'Backspace': {key: 'Backspace', code: 'Backspace', keyCode: 8},
            'Delete': {key: 'Delete', code: 'Delete', keyCode: 46},
            'ArrowUp': {key: 'ArrowUp', code: 'ArrowUp', keyCode: 38},
            'ArrowDown': {key: 'ArrowDown', code: 'ArrowDown', keyCode: 40},
            'ArrowLeft': {key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37},
            'ArrowRight': {key: 'ArrowRight', code: 'ArrowRight', keyCode: 39}
        };
        const keyInfo = keyMap[key] || {key, code: key, keyCode: 0};

        await sendCDP('Input.dispatchKeyEvent', {
            type: 'keyDown',
            key: keyInfo.key,
            code: keyInfo.code,
            windowsVirtualKeyCode: keyInfo.keyCode
        });
        await sendCDP('Input.dispatchKeyEvent', {
            type: 'keyUp',
            key: keyInfo.key,
            code: keyInfo.code,
            windowsVirtualKeyCode: keyInfo.keyCode
        });
    },

    async SCROLL({direction, distance}) {
        const deltaMap = {
            'up': {deltaX: 0, deltaY: -distance},
            'down': {deltaX: 0, deltaY: distance},
            'left': {deltaX: -distance, deltaY: 0},
            'right': {deltaX: distance, deltaY: 0}
        };
        const delta = deltaMap[direction] || {deltaX: 0, deltaY: distance};

        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mouseWheel',
            x: 400,
            y: 300,
            deltaX: delta.deltaX,
            deltaY: delta.deltaY
        });
    },

    async SCROLL_ELEMENT({selector, deltaX = 0, deltaY = 0}) {
        let x = 400, y = 300;
        if (selector) {
            const coords = await getElementCenter(selector);
            if (coords) {
                x = coords.x;
                y = coords.y;
            }
        }
        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mouseWheel',
            x, y,
            deltaX,
            deltaY
        });
    },

    async FOCUS({selector}) {
        await sendCDP('Runtime.evaluate', {
            expression: `document.querySelector('${selector.replace(/'/g, "\\'")}')?.focus()`
        });
    },

    async CLEAR({selector}) {
        await sendCDP('Runtime.evaluate', {
            expression: `
                const el = document.querySelector('${selector.replace(/'/g, "\\'")}');
                if (el) { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); }
            `
        });
    },

    async SELECT_OPTION({selector, value}) {
        await sendCDP('Runtime.evaluate', {
            expression: `
                const el = document.querySelector('${selector.replace(/'/g, "\\'")}');
                if (el) {
                    el.value = '${value.replace(/'/g, "\\'")}'; 
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
            `
        });
    },

    async GET_HTML({selector}) {
        const expression = selector
            ? `document.querySelector('${selector.replace(/'/g, "\\'")}')?.outerHTML`
            : 'document.documentElement.outerHTML';
        const result = await sendCDP('Runtime.evaluate', {
            expression,
            returnByValue: true
        });
        return result.result?.value;
    },

    async GET_TEXT({selector}) {
        const result = await sendCDP('Runtime.evaluate', {
            expression: `document.querySelector('${selector.replace(/'/g, "\\'")}')?.innerText`,
            returnByValue: true
        });
        return result.result?.value;
    },

    async GET_ATTRIBUTE({selector, attribute}) {
        const result = await sendCDP('Runtime.evaluate', {
            expression: `document.querySelector('${selector.replace(/'/g, "\\'")}')?.getAttribute('${attribute}')`,
            returnByValue: true
        });
        return result.result?.value;
    },

    async EVALUATE({script}) {
        const result = await sendCDP('Runtime.evaluate', {
            expression: script,
            returnByValue: true
        });
        return result.result?.value;
    },

    async WAIT_FOR_ELEMENT({selector, timeout = 5000}) {
        const startTime = Date.now();
        while (Date.now() - startTime < timeout) {
            const result = await sendCDP('Runtime.evaluate', {
                expression: `!!document.querySelector('${selector.replace(/'/g, "\\'")}')`,
                returnByValue: true
            });
            if (result.result?.value) return true;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw new Error(`Timeout waiting for element: ${selector}`);
    },

    async WAIT_FOR_NAVIGATION({timeout = 30000}) {
        // 简单实现：等待一段时间
        await new Promise(resolve => setTimeout(resolve, Math.min(timeout, 2000)));
    },

    async BACK() {
        await sendCDP('Runtime.evaluate', {
            expression: 'history.back()'
        });
        await new Promise(resolve => setTimeout(resolve, 500));
    },

    async FORWARD() {
        await sendCDP('Runtime.evaluate', {
            expression: 'history.forward()'
        });
        await new Promise(resolve => setTimeout(resolve, 500));
    },

    async REFRESH() {
        await sendCDP('Page.reload');
        await new Promise(resolve => setTimeout(resolve, 1000));
    },

    async NEW_TAB({url}) {
        await chrome.tabs.create({url});
    },

    async CLOSE_TAB() {
        const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
        if (tab) await chrome.tabs.remove(tab.id);
    },

    async SWITCH_TAB({tabId}) {
        await chrome.tabs.update(parseInt(tabId), {active: true});
    },

    async SET_VIEWPORT({width, height}) {
        await sendCDP('Emulation.setDeviceMetricsOverride', {
            width,
            height,
            deviceScaleFactor: 1,
            mobile: false
        });
    },

    async DRAG_DROP({sourceSelector, targetSelector}) {
        const source = await getElementCenter(sourceSelector);
        const target = await getElementCenter(targetSelector);
        if (!source) throw new Error(`Source element not found: ${sourceSelector}`);
        if (!target) throw new Error(`Target element not found: ${targetSelector}`);

        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mousePressed',
            x: source.x,
            y: source.y,
            button: 'left'
        });
        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: target.x,
            y: target.y
        });
        await sendCDP('Input.dispatchMouseEvent', {
            type: 'mouseReleased',
            x: target.x,
            y: target.y,
            button: 'left'
        });
    }
};

// 监听来自侧边栏的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'CDP_COMMAND') {
        const {command, params} = message;
        const handler = cdpHandlers[command];

        if (!handler) {
            sendResponse({error: `Unknown command: ${command}`});
            return true;
        }

        (async () => {
            try {
                const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
                if (tab && command !== 'NEW_TAB' && command !== 'CLOSE_TAB' && command !== 'SWITCH_TAB') {
                    await attachDebugger(tab.id);
                }
                const result = await handler(params || {});
                sendResponse({result});
            } catch (error) {
                console.error('CDP command error:', error);
                sendResponse({error: error.message});
            }
        })();

        return true; // 保持消息通道打开
    }
});

// 监听标签页关闭，分离调试器
chrome.tabs.onRemoved.addListener((tabId) => {
    if (currentDebugTarget?.tabId === tabId) {
        currentDebugTarget = null;
    }
});
