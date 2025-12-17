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
    console.log('Sidebar Tab Opener extension installed');
});
