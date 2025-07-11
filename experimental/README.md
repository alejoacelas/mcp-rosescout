# Building a Remote MCP Server on Cloudflare (Without Auth)

This example allows you to deploy a remote MCP server that doesn't require authentication on Cloudflare Workers. 

## Get started: 

[![Deploy to Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cloudflare/ai/tree/main/demos/remote-mcp-authless)

This will deploy your MCP server to a URL like: `remote-mcp-server-authless.<your-account>.workers.dev/sse`

Alternatively, you can use the command line below to get the remote MCP Server created on your local machine:
```bash
npm create cloudflare@latest -- my-mcp-server --template=cloudflare/ai/demos/remote-mcp-authless
```

## Customizing your MCP Server

To add your own [tools](https://developers.cloudflare.com/agents/model-context-protocol/tools/) to the MCP server, define each tool inside the `init()` method of `src/index.ts` using `this.server.tool(...)`. 

## Connect to Cloudflare AI Playground

You can connect to your MCP server from the Cloudflare AI Playground, which is a remote MCP client:

1. Go to https://playground.ai.cloudflare.com/
2. Enter your deployed MCP server URL (`remote-mcp-server-authless.<your-account>.workers.dev/sse`)
3. You can now use your MCP tools directly from the playground!

## Connect Claude Desktop to your MCP server

You can also connect to your remote MCP server from local MCP clients, by using the [mcp-remote proxy](https://www.npmjs.com/package/mcp-remote). 

To connect to your MCP server from Claude Desktop, follow [Anthropic's Quickstart](https://modelcontextprotocol.io/quickstart/user) and within Claude Desktop go to Settings > Developer > Edit Config.

Update with this configuration:

```json
{
  "mcpServers": {
    "calculator": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "http://localhost:8787/sse"  // or remote-mcp-server-authless.your-account.workers.dev/sse
      ]
    }
  }
}
```

## Security & Deployment

### Environment Variables

This application requires several API keys to function properly:

- `GOOGLE_MAPS_API_KEY` - Required for geocoding and distance calculations
- `CONSOLIDATED_SCREENING_LIST_API_KEY` - Required for screening list searches
- `GEMINI_API_KEY` - For Gemini AI integration
- `ANTHROPIC_API_KEY` - For Anthropic AI integration
- `OPENAI_API_KEY` - For OpenAI integration
- `NCBI_API_KEY` - For NCBI API access
- `CLOUDFLARE_API_TOKEN` - For Cloudflare API access

### Development Setup

1. Copy your API keys to `.dev.vars` file (already configured)
2. Run `npm run dev` to start development server

### Production Deployment

**⚠️ Important**: You must configure secrets before deploying to production.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions on:
- Setting up production secrets with Wrangler CLI
- Using the automated `upload-secrets.sh` script
- Security best practices

### Quick Deploy
```bash
# 1. Set up secrets (required)
./upload-secrets.sh

# 2. Deploy to Cloudflare Workers
npm run deploy
```

### Security Features

- ✅ **Development secrets** are stored in `.dev.vars` (gitignored)
- ✅ **Production secrets** are encrypted in Cloudflare Workers
- ✅ **No hardcoded API keys** in source code
- ✅ **Proper error handling** for missing environment variables
- ✅ **API key validation** on service initialization

Restart Claude and you should see the tools become available. 
