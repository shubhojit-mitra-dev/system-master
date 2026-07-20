// System Master Background Service Worker

console.info('System Master background service worker started');

// Track active tabs with content scripts
const activeTabs = new Set<number>();

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);

  if (message.type === 'CONTENT_SCRIPT_READY' && sender.tab?.id) {
    activeTabs.add(sender.tab.id);
    console.log('Content script ready on tab:', sender.tab.id);
    sendResponse({ success: true });
    return true;
  }

  if (message.type === 'GET_ACTIVE_TABS') {
    sendResponse({ tabs: Array.from(activeTabs) });
    return true;
  }

  if (message.type === 'EXTRACT_DIAGRAM' && sender.tab?.id) {
    // Forward to content script
    chrome.tabs.sendMessage(sender.tab.id, message)
      .then((response) => sendResponse(response))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Handle tab removal
chrome.tabs.onRemoved.addListener((tabId) => {
  activeTabs.delete(tabId);
  console.log('Tab removed:', tabId);
});

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  if (details.reason === 'install') {
    // Open welcome page or show notification
    chrome.tabs.create({
      url: 'https://eraser.io',
      active: true,
    });
  }
});

// Keep service worker alive by sending periodic messages
setInterval(() => {
  console.log('Service worker heartbeat');
}, 20000);
