# RoseScout MCP Server

A simple and functional [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server providing research and compliance tools for academic research.

## Features

This server provides tools for:

- **EuropePMC**: Search academic publications by ORCID
- **NIH Reporter**: Search grants by PI name, organization, or project number
- **ORCID**: Retrieve researcher profiles
- **Google Maps**: Geocode addresses and calculate distances
- **US Trade Screening**: Search the Consolidated Screening List for entity verification

## Installation

1. Install dependencies:

```bash
pip install -r requirements.txt
```

2. Copy `.env.example` to `.env` and add your API keys:

```bash
cp .env.example .env
```

3. Edit `.env` and add your API keys:
   - `GOOGLE_MAPS_API_KEY`: Get from [Google Cloud Console](https://developers.google.com/maps/documentation/javascript/get-api-key)
   - `CONSOLIDATED_SCREENING_LIST_API_KEY`: Get from [Trade.gov](https://www.trade.gov/api-documentation)

## Usage

### Run Locally

```bash
# Run with stdio transport (for Claude Desktop)
python server.py

# Or use fastmcp CLI
fastmcp run server.py
```

### Run as HTTP Server

```bash
fastmcp run server.py --transport http --port 8000
```

### Connect with Claude Desktop

Add this to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "rosescout": {
      "command": "python",
      "args": ["/path/to/mcp-rosescout/server.py"]
    }
  }
}
```

Or if using uv:

```json
{
  "mcpServers": {
    "rosescout": {
      "command": "uv",
      "args": ["run", "--with", "fastmcp", "--with", "httpx", "python", "/path/to/mcp-rosescout/server.py"]
    }
  }
}
```

## Available Tools

### EuropePMC

- `search_epmc_by_orcid`: Search publications by ORCID ID

### NIH Reporter

- `search_nih_grants_by_pi_name`: Search grants by Principal Investigator name
- `search_nih_grants_by_organization`: Search grants by organization name
- `get_nih_grant_by_number`: Get grant details by project number

### ORCID

- `get_orcid_profile`: Get researcher profile from ORCID

### Google Maps

- `get_coordinates`: Geocode an address to coordinates
- `calculate_distance`: Calculate distance between two addresses

### Screening List

- `search_screening_list`: Search the Consolidated Screening List for entities

## Development

Built with [FastMCP](https://github.com/jlowin/fastmcp), a fast and Pythonic way to build MCP servers.

## License

MIT
