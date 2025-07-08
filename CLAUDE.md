# MCP RoseScout - Background Check Tools for Life Sciences Researchers

## Project Overview
This repository contains an MCP (Model Context Protocol) server that provides background check tools for life sciences researchers. The server is deployed on Cloudflare Workers and integrates with multiple academic APIs to gather comprehensive researcher information.

## Architecture
- **Main Server**: TypeScript-based MCP server (`src/index.ts`) deployed on Cloudflare Workers
- **API Integrations**: Python modules in `code-samples/` for NIH Reporter, ORCID, and Europe PMC
- **Schemas**: Pydantic models for data validation and transformation
- **Services**: Business logic for researcher background checks

## Available APIs & Tools

### 1. NIH Reporter API (`code-samples/nih/`)
- **Purpose**: Fetch grant information from NIH Reporter database
- **Key Functions**:
  - `get_nih_grants_by_pi_name()` - Search grants by principal investigator name
  - `get_nih_grants_by_organization()` - Search grants by organization
  - `get_nih_grant_by_number()` - Get specific grant by project number
- **API Endpoint**: `https://api.reporter.nih.gov/v2`

### 2. ORCID API (`code-samples/orcid/`)
- **Purpose**: Fetch researcher profiles and publication data
- **Key Functions**:
  - `get_orcid_profile()` - Get complete researcher profile
  - `parse_affiliations()` - Extract education/employment history
- **API Endpoint**: `https://pub.orcid.org/v3.0`

### 3. Europe PMC API (`code-samples/epmc/`)
- **Purpose**: Fetch publication data and metadata
- **Key Functions**:
  - `get_epmc_publications_by_orcid()` - Get publications by ORCID ID
  - `parse_publication()` - Convert API response to PublicationRecord
- **API Endpoint**: `https://www.ebi.ac.uk/europepmc/webservices/rest`

## Development Commands

### Build & Deploy
```bash
npm run dev          # Start development server
npm run deploy       # Deploy to Cloudflare Workers
npm run start        # Start local server
```

### Code Quality
```bash
npm run format       # Format code with Biome
npm run lint:fix     # Fix linting issues
npm run type-check   # TypeScript type checking
```

## Configuration

### Environment Variables
- `NIH_API_KEY` - Optional API key for NIH Reporter (if needed)
- `ORCID_API_KEY` - Optional API key for ORCID API (if needed)

### API Configuration
Each API integration has its own configuration class:
- `NIHConfig` - NIH Reporter API settings
- `OrcidConfig` - ORCID API settings  
- `EpmcConfig` - Europe PMC API settings

## Current MCP Server Status
The current server (`src/index.ts`) implements basic calculator tools as a template. To integrate the researcher background check tools, the server needs to be updated to:

1. Import the Python API integration modules
2. Create MCP tools for each background check function
3. Handle async API calls and error responses
4. Structure response data for MCP client consumption

## Key Files
- `src/index.ts` - Main MCP server implementation
- `code-samples/nih/integrations/nih.py` - NIH Reporter API client
- `code-samples/orcid/integrations/orcid.py` - ORCID API client
- `code-samples/epmc/integrations/epmc.py` - Europe PMC API client
- `code-samples/*/services.py` - Service layer for each API
- `code-samples/*/schemas/` - Pydantic models for data validation

## Testing
Run tests specific to each API integration:
```bash
# Test NIH integration
python -m pytest code-samples/nih/

# Test ORCID integration  
python -m pytest code-samples/orcid/

# Test EPMC integration
python -m pytest code-samples/epmc/
```

## Deployment
Deploy the MCP server to Cloudflare Workers:
```bash
npm run deploy
```

The server will be available at: `https://remote-mcp-server-authless.<your-account>.workers.dev/sse`

## Claude Desktop Integration
To use with Claude Desktop, add to your MCP configuration:
```json
{
  "mcpServers": {
    "rosescout": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://remote-mcp-server-authless.<your-account>.workers.dev/sse"
      ]
    }
  }
}
```

## Next Steps
1. Integrate Python API modules into TypeScript MCP server
2. Create MCP tools for researcher background checks
3. Add comprehensive error handling and logging
4. Implement rate limiting and caching
5. Add authentication if required