#!/bin/bash

# Build script for Get Authorization Header Extension
# Creates a distributable ZIP package

VERSION="1.0.0"
PACKAGE_NAME="get-token-extension-v${VERSION}"

echo "🔨 Building Get Authorization Header Extension v${VERSION}"

# Clean up any existing package
if [ -f "${PACKAGE_NAME}.zip" ]; then
    echo "🗑️  Removing existing package..."
    rm "${PACKAGE_NAME}.zip"
fi

# Create the package
echo "📦 Creating package..."
zip -r "${PACKAGE_NAME}.zip" . \
    -x "*.git*" \
    -x "*.DS_Store*" \
    -x "node_modules/*" \
    -x "build.sh" \
    -x ".vscode/*"

# Show package info
echo "✅ Package created successfully!"
echo "📁 File: ${PACKAGE_NAME}.zip"
echo "📊 Size: $(du -h ${PACKAGE_NAME}.zip | cut -f1)"
echo ""
echo "📋 Package contents:"
unzip -l "${PACKAGE_NAME}.zip"

echo ""
echo "🚀 Ready for distribution!"
echo "   Users can install by extracting and loading unpacked in Chrome"
