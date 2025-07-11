#!/bin/bash

# upload-secrets.sh
# Script to upload secrets from .dev.vars to Cloudflare Workers

set -e

echo "🔑 Uploading secrets to Cloudflare Workers..."

if [ ! -f ".dev.vars" ]; then
    echo "❌ Error: .dev.vars file not found!"
    echo "Please ensure you have a .dev.vars file in the project root."
    exit 1
fi

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Error: wrangler CLI not found!"
    echo "Please install wrangler: npm install -g wrangler"
    exit 1
fi

# Read .dev.vars and upload each secret
while IFS='=' read -r key value; do
    # Skip empty lines and comments
    if [[ -n "$key" && ! "$key" =~ ^# && ! "$key" =~ ^[[:space:]]*$ ]]; then
        # Remove quotes from value if present
        value=$(echo "$value" | sed 's/^"//;s/"$//')
        
        echo "📤 Setting secret: $key"
        
        # Upload the secret
        if echo "$value" | wrangler secret put "$key"; then
            echo "✅ Successfully set: $key"
        else
            echo "❌ Failed to set: $key"
        fi
        
        echo ""
    fi
done < .dev.vars

echo "🎉 Secret upload process completed!"
echo ""
echo "📋 To verify secrets were uploaded, run:"
echo "   wrangler secret list"
echo ""
echo "🚀 You can now deploy your application with:"
echo "   npm run deploy" 