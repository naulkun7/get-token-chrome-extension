# Get Authorization Header

A clean, lightweight Chrome extension that captures Authorization headers from HTTP requests. Perfect for developers who need to quickly extract and copy authentication tokens.

## Features

- 🎯 **Smart Capture**: Automatically starts listening when no token exists
- 🔄 **One-Click Refresh**: Clear old tokens and capture new ones
- 📋 **Easy Copy**: Copy tokens with or without "Bearer " prefix
- 🌐 **Domain Display**: Shows which domain the token was captured from
- ⚡ **Auto-Stop**: Stops listening once a token is found
- 🔒 **Private**: All data stays local - nothing sent to external servers

## Installation

### Quick Installation Steps

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked" and select the extension folder
5. The extension icon will appear in your toolbar

_This extension will be available on the Chrome Web Store in the future_

## How to Use

### Basic Workflow

1. **Open the extension** by clicking the toolbar icon
2. **Navigate to your target website** in the active tab
3. **Click "Refresh"** to start capturing headers
4. **Perform login or API request** - the token will be captured automatically
5. **Copy the token** using the copy button

### Key Behaviors

- **Auto-start**: Extension automatically starts listening if no token exists when opened
- **Auto-stop**: Stops listening immediately after capturing a token
- **Real-time updates**: UI updates instantly when a token is captured
- **Session persistence**: Captured tokens persist until manually refreshed

### Bearer Prefix Control

Use the "Include Bearer prefix" checkbox to control token format:

- ✅ **Checked**: Copies as `Bearer eyJhbGciOiJIUzI1...`
- ❌ **Unchecked**: Copies as `eyJhbGciOiJIUzI1...`

## Privacy & Security

- **Local storage only**: All data stored in browser's session storage
- **No external connections**: Extension never sends data anywhere
- **Automatic cleanup**: Data cleared when browser session ends
- **Minimal permissions**: Only requests necessary Chrome APIs

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Permissions**: `webRequest`, `storage`, `clipboardWrite`, `activeTab`
- **Storage**: Chrome's session storage (temporary)
- **Framework**: Vanilla JavaScript, no dependencies

## Troubleshooting

### Token not appearing?

- Ensure you clicked "Refresh" before making requests
- Check that the website actually sends Authorization headers
- Try refreshing the page and redoing the login/API call

### Copy not working?

- Ensure your browser allows clipboard access for extensions
- Try clicking the copy button again

### Extension not loading?

- Verify all files are present in the extension folder
- Check Chrome's extension page for any error messages
- Ensure "Developer mode" is enabled

## File Structure

```
get-token-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker (header capture logic)
├── popup.html             # Extension popup interface
├── popup.css              # Popup styling
├── popup.js               # Popup functionality
├── icons/                 # Extension icons
│   ├── icon48.png
│   ├── icon64.png
│   └── icon128.png
├── LICENSE                # MIT license
└── README.md             # This file
```

## Development

### Making Changes

1. Edit the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes

### Key Files

- **`background.js`**: Handles HTTP request interception and token storage
- **`popup.js`**: Manages UI interactions and communication with background script
- **`popup.html/css`**: Extension interface and styling

## License

MIT License - feel free to modify and distribute.

## Version History

- **v1.0.0**: Initial release with core functionality
  - Authorization header capture
  - One-click copy with Bearer prefix control
  - Clean, compact UI
  - Auto-start/stop listening behavior

## Usage

### Basic Usage

1. Click the extension icon in your Chrome toolbar
2. Navigate to a website that makes authenticated API requests
3. Perform actions that trigger API calls (login, load profile, etc.)
4. Click "Refresh" in the extension popup
5. Copy the captured Authorization header with "Copy"

### Debug Mode

1. Enable "Enable debug logs" checkbox in the popup
2. View the debug log to see which requests contain authorization headers
3. Useful for troubleshooting which actions trigger authenticated requests

### DevTools Panel (Optional)

1. Uncomment the `"devtools_page"` line in `manifest.json`
2. Reload the extension
3. Open Chrome DevTools → "Authorization Header" tab
4. Same functionality as popup but integrated into DevTools

## Testing

### Manual Testing

1. **GitHub.com**: Login to GitHub, then navigate to settings or repositories
2. **Google APIs**: Use any Google service after authentication
3. **REST APIs**: Any modern web application with JWT/Bearer tokens
4. **Local Development**: Test with your own authenticated API endpoints

### Test Steps

1. Load the extension in Chrome
2. Open a site that uses authenticated requests
3. Open the extension popup
4. Trigger an authenticated action on the website
5. Click "Refresh" in the popup
6. Verify the Authorization header appears
7. Test the "Copy" functionality
8. Enable debug mode and verify request logging

## Permissions

This extension requires the following permissions:

- **`webRequest`**: To inspect outgoing HTTP request headers
- **`storage`**: To store captured headers and debug logs locally
- **`activeTab`**: To interact with the current browser tab
- **`clipboardWrite`**: To copy headers to clipboard
- **`host_permissions: <all_urls>`**: Required since users debug APIs across many different domains

### Privacy & Security

- **No data transmission**: All captured data stays local in your browser
- **Session storage**: Headers are stored in browser session storage (cleared when browser restarts)
- **No tracking**: The extension doesn't collect or transmit any personal data
- **Minimal scope**: Only captures Authorization headers, ignores all other data

## Architecture

### Manifest V3 Design

- **Service Worker**: Event-driven background script that captures headers
- **Session Storage**: Temporary storage that's cleared on browser restart
- **Modern APIs**: Uses latest Chrome extension APIs for optimal performance

### File Structure

```
├── manifest.json          # Extension configuration
├── background.js          # Service worker for header capture
├── popup.html/css/js      # Main popup interface
├── devtools/              # Optional DevTools panel
├── icons/                 # Extension icons
└── README.md             # This file
```

## Development

### Building from Source

```bash
# Clone the repository
git clone <repository-url>
cd get-token-extension

# Load in Chrome for testing
# No build step required - pure HTML/CSS/JS
```

### Adding Features

1. Edit the appropriate files (`background.js` for capture logic, `popup.js` for UI)
2. Reload the extension in `chrome://extensions`
3. Test your changes

## Chrome Web Store Submission

### Justification for Permissions

- **Purpose**: This extension helps developers and API testers extract authorization headers for debugging purposes
- **webRequest permission**: Essential for reading request headers as they're sent
- **Broad host permissions**: Necessary since developers work with APIs across many different domains
- **Local processing**: All header processing happens locally - no external servers involved

### Store Description

_"Get Authorization Header is a developer tool that captures HTTP Authorization headers from network requests for easy copying to API testing tools like Postman. Perfect for debugging authenticated APIs and extracting Bearer tokens. All data stays local in your browser."_

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

If you encounter issues:

1. Check the Chrome extension console for errors (`chrome://extensions` → Details → Inspect views → Service worker)
2. Verify the website is making authenticated requests
3. Try refreshing both the website and extension popup
4. Ensure debug mode is enabled to see request logs

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Version**: 1.0.0  
**Manifest Version**: 3  
**Compatibility**: Chrome 88+

---

_Created by **nhlua** - Netcompany_
