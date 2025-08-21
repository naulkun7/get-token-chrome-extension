# Installation Guide - Get Authorization Header Extension

## Installation Options

1. **Download and extract** `get-token-extension-v1.0.0.zip` to any folder
2. **Open Chrome** and go to `chrome://extensions/`
3. **Enable Developer mode** (toggle switch in top-right corner)
4. **Click "Load unpacked"** button
5. **Select the extracted folder** containing the extension files
6. **Done!** The extension icon will appear in your Chrome toolbar

## Using the Extension

1. Click the extension icon in your toolbar
2. Navigate to a website with authentication (like GitHub, Google, etc.)
3. Click "Refresh" in the extension popup
4. Perform login or make API requests
5. The authorization token will be captured automatically
6. Click "Copy" to copy the token to your clipboard

## Features

- ✅ Automatically captures authorization headers
- ✅ One-click copy to clipboard
- ✅ Toggle Bearer prefix on/off
- ✅ Shows which domain the token came from
- ✅ Light, clean interface
- ✅ All data stays local (privacy-focused)

## Troubleshooting

**Extension not appearing?**

- Make sure "Developer mode" is enabled in chrome://extensions
- Try refreshing the extensions page

**No token captured?**

- Click "Refresh" before performing login/API actions
- Make sure the website actually sends Authorization headers
- Try the debug mode to see all requests

**Copy not working?**

- Make sure Chrome has clipboard permissions
- Try clicking the copy button again

## Support

For issues or questions, refer to the full README.md file included in this package.

---

**Version**: 1.0.0 | **Created by**: nhlua - Netcompany
