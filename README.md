# Airtable MCP Server

A Model Context Protocol (MCP) server for Airtable, allowing AI models to interact with your Airtable bases, tables, and records.

This server is designed to be hosted on Cloudflare Workers but can also run locally.

## Features

- `airtable_list_bases`: List all bases you have access to.
- `airtable_list_tables`: List tables in a specific base.
- `airtable_list_records`: List records in a table with filtering and sorting.
- `airtable_get_record`: Get a specific record by ID.
- `airtable_create_records`: Create new records.
- `airtable_update_records`: Update existing records.
- `airtable_delete_records`: Delete records.

## Setup

### Prerequisites

- Airtable API Token: Get it from [Airtable Create Tokens](https://airtable.com/create/tokens). Required scopes: `data.records:read`, `data.records:write`, `schema.bases:read`.
- Cloudflare Account (for remote hosting).

### Environment Variables

- `AIRTABLE_API_TOKEN`: Your Airtable personal access token.
- `MCP_AUTH_KEY`: A secret key used to authorize connections to the `/mcp` endpoint.

## Deployment to Cloudflare Workers

1. Install dependencies:
   ```bash
   npm install
   ```

2. Login to Cloudflare:
   ```bash
   npx wrangler login
   ```

3. Deploy:
   ```bash
   npm run deploy
   ```

4. Set secrets on Cloudflare:
   ```bash
   npx wrangler secret put AIRTABLE_API_TOKEN
   ```

## Local Usage with Claude Desktop

Add this to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "airtable": {
      "command": "node",
      "args": ["/path/to/airtable-mcp-server/dist/index.js"],
      "env": {
        "AIRTABLE_API_TOKEN": "your-token-here"
      }
    }
  }
}
```

## Remote Usage (Claude.ai Connector)

URL: `https://your-worker.workers.dev/mcp?key=YOUR_MCP_AUTH_KEY`
