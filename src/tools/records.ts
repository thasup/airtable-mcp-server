import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getAirtable } from "../services/airtable-client.js";
import { jsonResponse, handleAirtableError } from "../utils.js";

export function registerRecordTools(server: McpServer): void {
  server.registerTool(
    "airtable_list_records",
    {
      description: "List records in a specific table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        view: z.string().optional().describe("Optional view name or ID"),
        maxRecords: z.number().optional().describe("Maximum records to return"),
        pageSize: z.number().optional().describe("The number of records returned in each request"),
        filterByFormula: z.string().optional().describe("Airtable formula for filtering"),
        fields: z.array(z.string()).optional().describe("Only return these fields"),
        sort: z.array(
          z.object({
            field: z.string(),
            direction: z.enum(["asc", "desc"]).optional()
          })
        ).optional().describe("A list of sort objects"),
        cellFormat: z.enum(["json", "string"]).optional().describe("The format that should be used for cell values"),
        timeZone: z.string().optional().describe("The time zone that should be used to format dates when using string as the cellFormat"),
        userLocale: z.string().optional().describe("The user locale that should be used to format dates when using string as the cellFormat"),
        returnFieldsByFieldId: z.boolean().optional().describe("Return field IDs instead of field names"),
        recordMetadata: z.array(z.string()).optional().describe("Record metadata to return, e.g. 'commentCount'"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        const { base_id, table_id_or_name, ...selectOptions } = args;

        const records = await table.select(selectOptions as any).all();

        return {
          content: [
            {
              type: "text",
              text: jsonResponse(
                records.map((r) => ({ id: r.id, fields: r.fields })),
                "Use airtable_get_record for full details of a specific record."
              ),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_get_record",
    {
      description: "Get a specific record from a table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        record_id: z.string().describe("The ID of the record"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        // @ts-ignore
        const record = await table.find(args.record_id);

        return {
          content: [
            {
              type: "text",
              text: jsonResponse({ id: record.id, fields: record.fields }),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_create_records",
    {
      description: "Create new records in a table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        records: z
          .array(
            z.object({
              fields: z.record(z.string(), z.any()).describe("The fields for the new record"),
            })
          )
          .describe("Array of record objects to create"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        // @ts-ignore
        const createdRecords = (await table.create(args.records as any)) as any[];

        return {
          content: [
            {
              type: "text",
              text: jsonResponse(
                createdRecords.map((r) => ({ id: r.id, fields: r.fields }))
              ),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_update_records",
    {
      description: "Update existing records in a table (partial update).",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        records: z
          .array(
            z.object({
              id: z.string().describe("The ID of the record to update"),
              fields: z.record(z.string(), z.any()).describe("The fields to update"),
            })
          )
          .describe("Array of record objects to update"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        // @ts-ignore
        const updatedRecords = (await table.update(args.records as any)) as any[];

        return {
          content: [
            {
              type: "text",
              text: jsonResponse(
                updatedRecords.map((r) => ({ id: r.id, fields: r.fields }))
              ),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_replace_records",
    {
      description: "Replace existing records in a table (destructive update, clears unspecified fields).",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        records: z
          .array(
            z.object({
              id: z.string().describe("The ID of the record to replace"),
              fields: z.record(z.string(), z.any()).describe("The fields to replace"),
            })
          )
          .describe("Array of record objects to replace"),
      },
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        // @ts-ignore
        const replacedRecords = (await table.replace(args.records as any)) as any[];

        return {
          content: [
            {
              type: "text",
              text: jsonResponse(
                replacedRecords.map((r) => ({ id: r.id, fields: r.fields }))
              ),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_delete_records",
    {
      description: "Delete records from a table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        record_ids: z.array(z.string()).describe("Array of record IDs to delete"),
      },
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        const deletedRecords = await table.destroy(args.record_ids);

        return {
          content: [
            {
              type: "text",
              text: jsonResponse(deletedRecords.map((r) => ({ id: r.id, deleted: true }))),
            },
          ],
        };
      } catch (e) {
        return { content: [{ type: "text", text: handleAirtableError(e) }] };
      }
    }
  );

  server.registerTool(
    "airtable_list_record_comments",
    {
      description: "List comments on a specific record.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        record_id: z.string().describe("The ID of the record"),
        offset: z.string().optional().describe("Optional offset for pagination")
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        let url = `https://api.airtable.com/v0/${args.base_id}/${args.table_id_or_name}/${args.record_id}/comments`;
        if (args.offset) {
          url += `?offset=${args.offset}`;
        }

        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` }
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
    "airtable_create_record_comment",
    {
      description: "Create a comment on a specific record.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        record_id: z.string().describe("The ID of the record"),
        text: z.string().describe("The text of the comment")
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async (args) => {
      try {
        const token = process.env.AIRTABLE_API_TOKEN;
        if (!token) throw new Error("AIRTABLE_API_TOKEN is not set");

        const url = `https://api.airtable.com/v0/${args.base_id}/${args.table_id_or_name}/${args.record_id}/comments`;
        const response = await fetch(url, {
          method: "POST",
          headers: { 
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
             text: args.text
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
