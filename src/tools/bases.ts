import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { jsonResponse, handleAirtableError } from "../utils.js";

export function registerBaseTools(server: McpServer): void {
  server.registerTool(
    "airtable_list_workspaces",
    {
      description: "List all workspaces the user has access to.",
      inputSchema: {},
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async () => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const response = await fetch("https://api.airtable.com/v0/meta/workspaces", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error(`Airtable API error: ${response.status} ${response.statusText}`);

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_list_bases",
    {
      description: "List all bases the user has access to.",
      inputSchema: {
        offset: z.string().optional().describe("Optional offset for pagination"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        let url = "https://api.airtable.com/v0/meta/bases";
        if (args.offset) {
          url += `?offset=${args.offset}`;
        }

        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error(`Airtable API error: ${response.status} ${response.statusText}`);

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_create_base",
    {
      description: "Create a new base in a workspace.",
      inputSchema: {
        workspaceId: z.string().describe("The ID of the workspace"),
        name: z.string().describe("The name of the new base"),
        tables: z.array(z.object({
          name: z.string(),
          description: z.string().optional(),
          fields: z.array(z.object({
            name: z.string(),
            type: z.string(),
            options: z.any().optional()
          }))
        })).describe("Initial tables to create in the base")
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const response = await fetch("https://api.airtable.com/v0/meta/bases", {
          method: "POST",
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: args.name,
            workspaceId: args.workspaceId,
            tables: args.tables
          })
        });

        if (!response.ok) throw new Error(`Airtable API error: ${response.status} ${response.statusText}`);

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_list_tables",
    {
      description: "List all tables in a specific Airtable base.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const url = `https://api.airtable.com/v0/meta/bases/${args.base_id}/tables`;
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error(`Airtable API error: ${response.status} ${response.statusText}`);

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_get_table_schema",
    {
      description: "Get the schema for a specific table in a base.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table")
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const url = `https://api.airtable.com/v0/meta/bases/${args.base_id}/tables`;
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error(`Airtable API error: ${response.status} ${response.statusText}`);

        const data = (await response.json()) as any;
        const table = data.tables?.find((t: any) => t.id === args.table_id_or_name || t.name === args.table_id_or_name);
        
        if (!table) {
           throw new Error(`Table not found: ${args.table_id_or_name}`);
        }

        return { content: [{ type: "text", text: jsonResponse(table) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_create_table",
    {
      description: "Create a new table in a base.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        name: z.string().describe("The name of the new table"),
        description: z.string().optional().describe("The description of the new table"),
        fields: z.array(z.object({
          name: z.string(),
          type: z.string(),
          options: z.any().optional()
        })).describe("Initial fields to create in the table")
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const response = await fetch(`https://api.airtable.com/v0/meta/bases/${args.base_id}/tables`, {
          method: "POST",
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: args.name,
            description: args.description,
            fields: args.fields
          })
        });

        if (!response.ok) {
           const errText = await response.text();
           throw new Error(`Airtable API error: ${response.status} ${response.statusText} - ${errText}`);
        }

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_create_field",
    {
      description: "Create a new field in a table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id: z.string().describe("The ID of the table (must be table ID, not name)"),
        name: z.string().describe("The name of the new field"),
        type: z.string().describe("The type of the field"),
        description: z.string().optional().describe("The description of the field"),
        options: z.any().optional().describe("Additional options for the field type")
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const response = await fetch(`https://api.airtable.com/v0/meta/bases/${args.base_id}/tables/${args.table_id}/fields`, {
          method: "POST",
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: args.name,
            type: args.type,
            description: args.description,
            options: args.options
          })
        });

        if (!response.ok) {
           const errText = await response.text();
           throw new Error(`Airtable API error: ${response.status} ${response.statusText} - ${errText}`);
        }

        const data = await response.json();
        return { content: [{ type: "text", text: jsonResponse(data) }] };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );
}
