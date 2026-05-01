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
        filterByFormula: z.string().optional().describe("Airtable formula for filtering"),
      },
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
    async (args) => {
      try {
        const airtable = getAirtable();
        const base = airtable.base(args.base_id);
        const table = base(args.table_id_or_name);

        const records = await table
          .select({
            view: args.view,
            maxRecords: args.maxRecords,
            filterByFormula: args.filterByFormula,
          })
          .all();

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
              fields: z.record(z.any()).describe("The fields for the new record"),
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
      description: "Update existing records in a table.",
      inputSchema: {
        base_id: z.string().describe("The ID of the base"),
        table_id_or_name: z.string().describe("The ID or name of the table"),
        records: z
          .array(
            z.object({
              id: z.string().describe("The ID of the record to update"),
              fields: z.record(z.any()).describe("The fields to update"),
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
}
