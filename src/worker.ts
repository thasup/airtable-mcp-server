import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { McpAgent } from "agents/mcp";
import { setAirtableToken } from "./services/airtable-client.js";
import { registerBaseTools, registerRecordTools } from "./tools/index.js";

export interface Env {
  AIRTABLE_API_TOKEN: string;
  MCP_AUTH_KEY: string;
}

export class AirtableMCP extends McpAgent<Env> {
  server = new McpServer({
    name: "airtable-mcp-server",
    version: "1.0.0",
  });

  async init() {
    if (this.env.AIRTABLE_API_TOKEN) {
      setAirtableToken(this.env.AIRTABLE_API_TOKEN);
    }

    registerBaseTools(this.server);
    registerRecordTools(this.server);
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);

    if (url.pathname === "/mcp") {
      // Auth via ?key= query param (claude.ai connectors can't send custom headers)
      const key = url.searchParams.get("key");
      if (!env.MCP_AUTH_KEY || key !== env.MCP_AUTH_KEY) {
        return new Response("Unauthorized", { status: 401 });
      }

      return AirtableMCP.serve("/mcp").fetch(request, env, ctx);
    }

    return new Response("Airtable MCP Server is running. Use /mcp?key=YOUR_KEY to connect.", { status: 200 });
  },
};
