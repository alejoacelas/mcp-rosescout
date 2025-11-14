# MCP RoseScout

A simple Model Context Protocol (MCP) server for accessing academic research and compliance data. Built with [FastMCP](https://github.com/punkpeye/fastmcp) for easy demonstration and deployment.

## Features

RoseScout provides MCP tools for:

- **Europe PMC**: Search academic publications by ORCID
- **NIH Reporter**: Search grants by PI name, organization, or grant number
- **ORCID**: Get comprehensive researcher profiles
- **Google Maps**: Geocoding and distance calculations
- **Screening Lists**: Search U.S. Consolidated Screening List for sanctions/compliance

## Quick Start

### Installation

```bash
# Install dependencies
npm install
```

### Configuration

Copy the example environment file and add your API keys:

```bash
cp env.example .env
```

Edit `.env` and add your API keys:

```env
GOOGLE_MAPS_API_KEY=your_key_here
CONSOLIDATED_SCREENING_LIST_API_KEY=your_key_here
```

**Note**: Europe PMC, NIH Reporter, and ORCID APIs don't require API keys.

### Running the Server

**For Claude Desktop (stdio mode)**:
```bash
npm run dev
```

**For HTTP/SSE mode** (for testing or remote access):
```bash
npm run dev:http
# Server will run at http://localhost:8080/mcp
# SSE endpoint at http://localhost:8080/sse
```

## Connect to Claude Desktop

Add this configuration to your Claude Desktop config file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "rosescout": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-rosescout/dist/index.js"],
      "env": {
        "GOOGLE_MAPS_API_KEY": "your_key_here",
        "CONSOLIDATED_SCREENING_LIST_API_KEY": "your_key_here"
      }
    }
  }
}
```

Or use `npx tsx` for development:

```json
{
  "mcpServers": {
    "rosescout": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/mcp-rosescout/src/index.ts"],
      "env": {
        "GOOGLE_MAPS_API_KEY": "your_key_here",
        "CONSOLIDATED_SCREENING_LIST_API_KEY": "your_key_here"
      }
    }
  }
}
```

Restart Claude Desktop to see the tools.

## Available Tools

### Europe PMC
- `search_epmc_by_orcid` - Search publications by ORCID ID
- `get_publication_details` - Get detailed publication information

### NIH Reporter
- `search_nih_grants_by_pi_name` - Search grants by PI name
- `search_nih_grants_by_organization` - Search grants by organization
- `get_nih_grant_by_number` - Get grant details by project number

### ORCID
- `get_orcid_profile` - Get comprehensive researcher profile

### Google Maps
- `get_coordinates` - Geocode an address to coordinates
- `calculate_distance` - Calculate distance between two addresses

### Screening Lists
- `search_screening_list` - Search U.S. Consolidated Screening List

## Development

```bash
# Run in development mode
npm run dev

# Type check
npm run type-check

# Format code
npm run format

# Build for production
npm run build

# Run production build
npm start
```

## API Keys

- **Google Maps API**: Get yours at [Google Cloud Console](https://console.cloud.google.com/)
- **Screening List API**: Get yours at [Trade.gov Developer Portal](https://developer.trade.gov/)

## Built With

- [FastMCP](https://github.com/punkpeye/fastmcp) - Simple TypeScript MCP framework
- [Zod](https://github.com/colinhacks/zod) - Schema validation
- TypeScript

## License

MIT
