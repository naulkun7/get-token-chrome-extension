// config.js
// Centralized configuration for the Get Bearer Token extension

const ExtensionConfig = {
  // Debug settings
  DEBUG_MODE: false, // Set to false for production release

  // Extension metadata
  EXTENSION_NAME: "GetAuthHeader",
  VERSION: "1.0.0",

  // Performance settings
  TOKEN_CAPTURE_DELAY: 1000, // ms - delay before stopping listening after token capture
  PAGE_RELOAD_DEBOUNCE: 100, // ms - debounce for page reload detection

  // UI settings
  STATUS_TIMEOUT: 2000, // ms - default status message timeout
  COPY_FEEDBACK_TIMEOUT: 1600, // ms - copy button feedback timeout
};

// Debug logging helper function
function debugLog(level, context, message, ...args) {
  if (ExtensionConfig.DEBUG_MODE) {
    const contextSuffix = context ? `-${context}` : "";
    const prefix = `[${ExtensionConfig.EXTENSION_NAME}${contextSuffix}]`;
    console[level](prefix, message, ...args);
  }
}

// Export for use in other scripts
if (typeof module !== "undefined" && module.exports) {
  // Node.js environment (if needed for build tools)
  module.exports = { ExtensionConfig, debugLog };
} else {
  // Chrome extension environment - make available globally
  // Use self for service workers, window for popup scripts
  let globalScope;
  if (typeof self !== "undefined") {
    globalScope = self;
  } else if (typeof window !== "undefined") {
    globalScope = window;
  } else {
    globalScope = {};
  }

  globalScope.ExtensionConfig = ExtensionConfig;
  globalScope.debugLog = debugLog;
}
