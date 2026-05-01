#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerBaseTools, registerRecordTools } from "./tools/index.js";

const token = process.env.AIRTABLE_API_TOKEN;
if (!token) {
  console.error(
    "Error: AIRTABLE_API_TOKEN environment variable is required.\n" +
      "Get your personal access token from https://airtable.com/create/tokens"
  );
  process.exit(1);
}

const server = new McpServer({
  name: "airtable-mcp-server",
  version: "1.0.0",
});

registerBaseTools(server);
registerRecordTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
