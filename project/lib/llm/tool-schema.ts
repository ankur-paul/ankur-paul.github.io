// One JSON Schema per tool, shared by both adapters (PLAN.md §5.1: tools are written once as zod).
import { z } from "zod";
import type { ToolDef } from "./types";

/** The tool's input as JSON Schema, without the `$schema` key neither provider wants. */
export function toolJsonSchema(tool: ToolDef): Record<string, unknown> {
  const schema = z.toJSONSchema(tool.input) as Record<string, unknown>;
  delete schema.$schema;
  return schema;
}
