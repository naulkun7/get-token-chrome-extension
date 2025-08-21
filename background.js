const STORAGE_KEYS = {
  HEADER: "authHeader",
  UPDATED: "lastUpdated",
  ACTIVE_TAB: "activeTabId",
  LISTENING: "isListening",
  CAPTURED_DOMAIN: "capturedDomain",
};

let activeTabId = null;
let isListening = false;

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
  } catch (error) {
    console.error("[GetAuthHeader] Failed to start listening:", error);
  }
}

// Stop listening for headers
async function stopListening() {
  if (!isListening) return;

  isListening = false;
  activeTabId = null;

  await setSession({
    [STORAGE_KEYS.LISTENING]: false,
    [STORAGE_KEYS.ACTIVE_TAB]: null,
  });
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
    // Only process if we're actively listening
    if (!isListening) {
      return;
    }

    if (!details.requestHeaders) return;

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

      // Notify popup about the new header
      try {
        chrome.runtime.sendMessage({
          type: "headerCaptured",
          header: foundHeader,
          domain: domain,
          timestamp: Date.now(),
        });
      } catch (e) {
        // Popup might not be open, which is fine
        console.warn("Popup not open, cannot notify header capture:", e);
      }

      // STOP listening after capturing a token
      await stopListening();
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
