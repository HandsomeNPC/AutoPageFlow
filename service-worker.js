// Service Worker - Chrome Extension Lifecycle Events Only

// Open sidebar when extension icon is clicked
chrome.action.onClicked.addListener(async (tab) => {
    try {
        await chrome.sidePanel.open({tabId: tab.id});
        console.log('Sidebar opened');
    } catch (error) {
        console.error('Error opening sidebar:', error);
    }
});

// Extension installation
chrome.runtime.onInstalled.addListener(() => {
    console.log('AutoPageFlow extension installed');
});
