// Import configuration
importScripts("../config.js");

const STORAGE_KEYS = {
  HEADER: "authHeader",
  UPDATED: "lastUpdated",
  ACTIVE_TAB: "activeTabId",
  LISTENING: "isListening",
  CAPTURED_DOMAIN: "capturedDomain",
};

// Use centralized debug logging
function log(level, message, ...args) {
  debugLog(level, "Background", message, ...args);
}

let activeTabId = null;
let isListening = false;
let tabUpdateListener = null;
let tabActivationListener = null;
let pageReloadTimeout = null;
let lastStoredTabId = null; // Cache to avoid redundant storage writes

// Cleanup function to prevent memory leaks
function cleanup() {
  if (pageReloadTimeout) {
    clearTimeout(pageReloadTimeout);
    pageReloadTimeout = null;
  }

  // Remove tab listener when not needed
  if (
    tabUpdateListener &&
    chrome.tabs.onUpdated.hasListener(tabUpdateListener)
  ) {
    chrome.tabs.onUpdated.removeListener(tabUpdateListener);
    tabUpdateListener = null;
  }

  // Remove tab activation listener when not needed
  if (
    tabActivationListener &&
    chrome.tabs.onActivated.hasListener(tabActivationListener)
  ) {
    chrome.tabs.onActivated.removeListener(tabActivationListener);
    tabActivationListener = null;
  }

  // Reset cached values
  lastStoredTabId = null;
}

async function getSession(keys) {
  return new Promise((resolve) => {
    chrome.storage.session.get(keys, resolve);
  });
}

async function setSession(obj) {
  return new Promise((resolve) => {
    chrome.storage.session.set(obj, resolve);
  });
}

// Start listening for headers from active tab
async function startListening() {
  if (isListening) return;

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) return;

    activeTabId = tabs[0].id;
    isListening = true;

    await setSession({
      [STORAGE_KEYS.ACTIVE_TAB]: activeTabId,
      [STORAGE_KEYS.LISTENING]: true,
    });

    // Add tab listener only when actively listening
    addTabUpdateListener();
    // Add tab activation listener to track active tab changes
    addTabActivationListener();
  } catch (error) {
    log("error", "Failed to start listening:", error);
  }
}

// Stop listening for headers
async function stopListening() {
  if (!isListening) return;

  isListening = false;
  activeTabId = null;

  // Clean up resources
  cleanup();

  await setSession({
    [STORAGE_KEYS.LISTENING]: false,
    [STORAGE_KEYS.ACTIVE_TAB]: null,
  });
}

// Auto-start listening when a page is reloaded
async function handlePageReload(tabId) {
  // Only auto-start if this is the active tab we were monitoring
  if (activeTabId === tabId || !isListening) {
    // Debounce page reload handling to prevent multiple rapid triggers
    if (pageReloadTimeout) {
      clearTimeout(pageReloadTimeout);
    }

    pageReloadTimeout = setTimeout(async () => {
      // Ensure we're listening for new tokens
      if (!isListening) {
        await startListening();
      }
      pageReloadTimeout = null;
    }, ExtensionConfig.PAGE_RELOAD_DEBOUNCE);
  }
}

// Optimized tab update listener - only added when needed
function addTabUpdateListener() {
  if (tabUpdateListener || !isListening) return;

  tabUpdateListener = async (tabId, changeInfo, tab) => {
    // Early exit for performance - only process loading status and only if we're listening
    if (changeInfo.status !== "loading" || !tab.url || !isListening) {
      return;
    }

    // Optimized: Check if this tab is the active one WITHOUT making expensive API calls
    // We'll rely on the tab activation listener to track the current active tab
    if (activeTabId && tabId !== activeTabId) {
      return;
    }

    try {
      // If we don't have an activeTabId set, verify this is the active tab (one-time check)
      if (!activeTabId) {
        const activeTabs = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (activeTabs.length === 0 || activeTabs[0].id !== tabId) {
          return;
        }
        activeTabId = tabId;
      }

      // Only update storage if tab ID actually changed (avoid redundant writes)
      if (lastStoredTabId !== activeTabId) {
        await setSession({
          [STORAGE_KEYS.ACTIVE_TAB]: activeTabId,
        });
        lastStoredTabId = activeTabId;
      }
    } catch (error) {
      log("error", "Error checking active tab:", error);
      return;
    }

    try {
      // Start listening for new tokens
      await handlePageReload(tabId);

      // Notify popup if it's open (non-blocking)
      chrome.runtime
        .sendMessage({
          type: "pageReloaded",
          tabId: tabId,
          url: tab.url,
        })
        .catch(() => {
          // Popup not open - this is expected and fine
        });
    } catch (error) {
      log("error", "Error handling page reload:", error);
    }
  };

  chrome.tabs.onUpdated.addListener(tabUpdateListener);
}

// Add tab activation listener to track active tab changes
function addTabActivationListener() {
  if (tabActivationListener || !isListening) return;

  tabActivationListener = async (activeInfo) => {
    // Update the active tab ID when user switches tabs
    if (isListening && activeInfo.tabId !== activeTabId) {
      activeTabId = activeInfo.tabId;

      // Only update storage if tab ID actually changed (avoid redundant writes)
      if (lastStoredTabId !== activeTabId) {
        await setSession({
          [STORAGE_KEYS.ACTIVE_TAB]: activeTabId,
        });
        lastStoredTabId = activeTabId;
      }

      // Optimized: Only get tab info and notify if popup might be open
      // Reduce unnecessary chrome.tabs.get calls
      try {
        const tab = await chrome.tabs.get(activeTabId);
        chrome.runtime
          .sendMessage({
            type: "tabChanged",
            tabId: activeTabId,
            url: tab.url,
          })
          .catch(() => {
            // Popup not open - this is expected and fine
          });
      } catch (error) {
        // Tab might have been closed, just ignore
        log("warn", "Tab no longer exists:", error.message);
      }
    }
  };

  chrome.tabs.onActivated.addListener(tabActivationListener);
}

(async () => {
  const data = await getSession(Object.values(STORAGE_KEYS));
  const sets = {};
  if (data[STORAGE_KEYS.LISTENING] === undefined)
    sets[STORAGE_KEYS.LISTENING] = false;
  if (Object.keys(sets).length) await setSession(sets);
})();

// Listen for outgoing request headers - ONLY when actively listening
chrome.webRequest.onBeforeSendHeaders.addListener(
  async (details) => {
    // Early exit for performance - only process if actively listening
    if (!isListening) {
      return;
    }

    // Strict tab filtering - only process requests from the active tab
    if (!activeTabId || details.tabId !== activeTabId) {
      return;
    }

    // Quick check for authorization header existence before processing
    if (
      !details.requestHeaders?.some(
        (hdr) => hdr.name.toLowerCase() === "authorization"
      )
    ) {
      return;
    }

    let foundHeader;
    for (const hdr of details.requestHeaders) {
      if (hdr.name.toLowerCase() === "authorization") {
        foundHeader = hdr.value;
        break;
      }
    }

    if (foundHeader) {
      const domain = new URL(details.url).hostname;
      await setSession({
        [STORAGE_KEYS.HEADER]: foundHeader,
        [STORAGE_KEYS.UPDATED]: Date.now(),
        [STORAGE_KEYS.CAPTURED_DOMAIN]: domain,
      });

      // Notify popup about the new header (non-blocking)
      chrome.runtime
        .sendMessage({
          type: "headerCaptured",
          header: foundHeader,
          domain: domain,
          timestamp: Date.now(),
        })
        .catch(() => {
          // Popup not open - this is expected and fine
        });

      // Delay stopping to allow popup to retrieve the token
      setTimeout(async () => {
        await stopListening();
      }, ExtensionConfig.TOKEN_CAPTURE_DELAY);
    }
  },
  { urls: ["<all_urls>"] },
  ["requestHeaders", "extraHeaders"]
);

// Message handling
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "startListening": {
        await startListening();
        sendResponse({ success: true, listening: isListening });
        break;
      }
      case "stopListening": {
        await stopListening();
        sendResponse({ success: true, listening: isListening });
        break;
      }
      case "clearCapturedData": {
        // Clear captured data for refresh
        await setSession({
          [STORAGE_KEYS.HEADER]: null,
          [STORAGE_KEYS.UPDATED]: null,
          [STORAGE_KEYS.CAPTURED_DOMAIN]: null,
        });
        sendResponse({ success: true, cleared: true });
        break;
      }
      case "getLatestHeader": {
        const data = await getSession([
          STORAGE_KEYS.HEADER,
          STORAGE_KEYS.UPDATED,
          STORAGE_KEYS.CAPTURED_DOMAIN,
        ]);
        sendResponse({
          header: data[STORAGE_KEYS.HEADER] || null,
          lastUpdated: data[STORAGE_KEYS.UPDATED] || null,
          capturedDomain: data[STORAGE_KEYS.CAPTURED_DOMAIN] || null,
        });
        break;
      }
      default:
        sendResponse({ error: "Unknown message type" });
    }
  })();
  return true;
});

// Cleanup when extension is suspended or updated
chrome.runtime.onSuspend.addListener(() => {
  cleanup();
});

// Cleanup when extension starts up (in case of improper shutdown)
chrome.runtime.onStartup.addListener(() => {
  cleanup();
});
