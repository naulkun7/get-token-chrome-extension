// popup.js
// Simple UI for displaying captured authorization headers

const headerPre = document.getElementById("header");
const refreshBtn = document.getElementById("refreshBtn");
const copyBtn = document.getElementById("copyBtn");
const includeBearer = document.getElementById("includeBearer");
const domainInput = document.getElementById("domainInput");
const timestampEl = document.getElementById("timestamp");
const statusEl = document.getElementById("status");

let currentHeader = null;
let currentDomain = null;
let isListening = false;
let statusTimeout = null;
let copyTimeout = null;

// Use centralized debug logging
function log(level, message, ...args) {
  debugLog(level, "Popup", message, ...args);
}

// Cleanup function to prevent memory leaks
function cleanup() {
  if (statusTimeout) {
    clearTimeout(statusTimeout);
    statusTimeout = null;
  }
  if (copyTimeout) {
    clearTimeout(copyTimeout);
    copyTimeout = null;
  }
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour12: false });
}

function renderHeader() {
  if (!currentHeader) {
    headerPre.textContent = "No header captured yet";
    copyBtn.disabled = true;
    return;
  }
  copyBtn.disabled = false;
  headerPre.textContent = currentHeader;
}

function renderDomain() {
  if (currentDomain) {
    domainInput.value = currentDomain;
  } else {
    domainInput.value = "No domain captured yet";
  }
}

function renderTimestamp(ts) {
  timestampEl.textContent = ts ? `Updated: ${formatTime(ts)}` : "";
}

function setStatus(msg, timeout = ExtensionConfig.STATUS_TIMEOUT) {
  // Clear existing timeout to prevent multiple timeouts
  if (statusTimeout) {
    clearTimeout(statusTimeout);
    statusTimeout = null;
  }

  statusEl.textContent = msg;
  if (timeout) {
    statusTimeout = setTimeout(() => {
      if (statusEl.textContent === msg) {
        statusEl.textContent = "";
      }
      statusTimeout = null;
    }, timeout);
  }
}

function sendMessage(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, resolve);
  });
}

// Start listening for headers from current tab
async function startListening() {
  try {
    const res = await sendMessage({ type: "startListening" });
    isListening = res.listening;
  } catch (e) {
    log("error", "Failed to start monitoring:", e);
  }
}

// Stop listening for headers
async function stopListening() {
  try {
    const res = await sendMessage({ type: "stopListening" });
    isListening = res.listening;
  } catch (e) {
    log("error", "Failed to stop monitoring:", e);
  }
}

async function loadExistingData() {
  setStatus("Loading...", 0);
  try {
    const res = await sendMessage({ type: "getLatestHeader" });
    currentHeader = res?.header || null;
    currentDomain = res?.capturedDomain || null;
    renderHeader();
    renderDomain();
    renderTimestamp(res?.lastUpdated);
    setStatus("");
  } catch (e) {
    log("error", "Load failed:", e);
    setStatus("Error loading");
  }
}

async function refreshHeader() {
  setStatus("Clearing old data and restarting capture...", 0);
  try {
    // Clear old captured data
    await sendMessage({ type: "clearCapturedData" });
    currentHeader = null;
    currentDomain = null;
    renderHeader();
    renderDomain();
    renderTimestamp(null);

    // Restart listening for new headers
    await startListening();

    // Show which tab we're now monitoring
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length > 0) {
        const url = new URL(tabs[0].url);
        domainInput.value = `Listening from: ${url.hostname}`;
        setStatus(`Ready to capture fresh token from ${url.hostname}`, 3000);
      }
    });
  } catch (e) {
    log("error", "Refresh failed:", e);
    setStatus("Error during refresh");
  }
}

async function copyHeader() {
  if (!currentHeader) return;

  let textToCopy = currentHeader;

  // Remove Bearer prefix if it exists and checkbox is unchecked
  if (
    !includeBearer.checked &&
    currentHeader.toLowerCase().startsWith("bearer ")
  ) {
    textToCopy = currentHeader.substring(7); // Remove "Bearer " (7 characters)
  }
  // Add Bearer prefix if checkbox is checked and it doesn't exist
  else if (
    includeBearer.checked &&
    !currentHeader.toLowerCase().startsWith("bearer ")
  ) {
    textToCopy = "Bearer " + currentHeader;
  }

  try {
    await navigator.clipboard.writeText(textToCopy);
    copyBtn.classList.add("copy-ok");
    copyBtn.textContent = "Copied!";
    setStatus("Copied");

    // Clear existing copy timeout
    if (copyTimeout) {
      clearTimeout(copyTimeout);
    }

    copyTimeout = setTimeout(() => {
      copyBtn.classList.remove("copy-ok");
      copyBtn.textContent = "Copy";
      copyTimeout = null;
    }, ExtensionConfig.COPY_FEEDBACK_TIMEOUT);
  } catch (e) {
    log("error", "Copy failed:", e);
    setStatus("Copy failed");
  }
}

// Event listeners
refreshBtn.addEventListener("click", refreshHeader);
copyBtn.addEventListener("click", copyHeader);

// Handle popup close - stop listening and cleanup
window.addEventListener("beforeunload", () => {
  cleanup();
  if (isListening) {
    sendMessage({ type: "stopListening" });
  }
});

// Listen for real-time header updates from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "headerCaptured") {
    currentHeader = message.header;
    currentDomain = message.domain;
    renderHeader();
    renderDomain();
    renderTimestamp(message.timestamp);
    setStatus("Authorization header captured!", 3000);
    sendResponse({ received: true });
  } else if (message.type === "pageReloaded") {
    // Handle page reload notification
    const url = new URL(message.url);
    setStatus(
      `Page reloaded - listening for tokens from ${url.hostname}...`,
      3000
    );

    // Don't clear current token immediately - keep it until new one is captured
    // Only update domain input to show we're listening
    domainInput.value = `Listening from: ${url.hostname}`;

    sendResponse({ received: true });
  } else if (message.type === "tabChanged") {
    // Handle tab change notification
    const url = new URL(message.url);
    setStatus(`Switched to ${url.hostname} - listening for tokens...`, 3000);

    // Update domain input to show we're listening to the new tab
    domainInput.value = `Listening from: ${url.hostname}`;

    sendResponse({ received: true });
  }
});

// Initial load - load existing data and auto-start listening
(async function init() {
  await loadExistingData(); // Load any existing header

  // Always start listening when popup opens to capture fresh tokens
  await startListening();

  // Show which tab we're monitoring
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length > 0) {
      const url = new URL(tabs[0].url);
      const hostname = url.hostname;

      if (currentHeader) {
        setStatus(`Ready to capture from ${hostname}`, 3000);
      } else {
        setStatus(
          `Listening for authorization headers from ${hostname}...`,
          3000
        );
      }
    } else {
      setStatus("Listening for authorization headers...", 3000);
    }
  });
})();
