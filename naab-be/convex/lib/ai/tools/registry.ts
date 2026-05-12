import { AppError, ERROR_CODES } from "../../errors";
import { isAppError } from "../../errors";
import { BILLING_TOOLS } from "./billing";
import { CLINIC_TOOLS } from "./clinic";
import { INVENTORY_TOOLS } from "./inventory";
import { PATIENT_TOOLS } from "./patients";
import { VISIT_TOOLS } from "./visits";
import type {
  AITool,
  AIToolContext,
  AIToolFailure,
  AIToolOutcome,
} from "./types";

export const ALL_TOOLS: readonly AITool[] = [
  ...PATIENT_TOOLS,
  ...VISIT_TOOLS,
  ...BILLING_TOOLS,
  ...INVENTORY_TOOLS,
  ...CLINIC_TOOLS,
];

const TOOL_INDEX = new Map<string, AITool>(
  ALL_TOOLS.map((tool) => [tool.name, tool]),
);

export function getAllTools(): readonly AITool[] {
  return ALL_TOOLS;
}

export function getToolByName(name: string): AITool | undefined {
  return TOOL_INDEX.get(name);
}

export function userMayUseTool(
  tool: AITool,
  permissions: ReadonlySet<string>,
): boolean {
  if (tool.requiredAnyPermission.length === 0) return true;
  if (permissions.has("*")) return true;
  for (const perm of tool.requiredAnyPermission) {
    if (permissions.has(perm)) return true;
  }
  return false;
}

export function getToolsForUser(
  permissions: ReadonlySet<string>,
): readonly AITool[] {
  return ALL_TOOLS.filter((tool) => userMayUseTool(tool, permissions));
}

export function describeAvailableToolsForPrompt(
  permissions: ReadonlySet<string>,
): string {
  const lines: string[] = [];
  for (const tool of getToolsForUser(permissions)) {
    lines.push(`- ${tool.name} (${tool.side}): ${tool.description}`);
  }
  return lines.join("\n");
}

/**
 * Execute a tool with strong server-side guardrails:
 *  - tool must exist
 *  - args must JSON-parse + pass tool's parseArgs validator
 *  - caller must currently hold one of the tool's required permissions
 *  - any thrown error is normalized to a typed failure
 */
export async function runTool(
  toolName: string,
  rawArgsJson: string,
  ctx: AIToolContext,
): Promise<AIToolOutcome> {
  const tool = getToolByName(toolName);
  if (!tool) {
    return failure("AI_TOOL_NOT_FOUND", `Unknown tool: ${toolName}`);
  }

  if (!userMayUseTool(tool, ctx.permissions)) {
    return failure(
      ERROR_CODES.AI_TOOL_NOT_PERMITTED,
      `Permission denied for tool ${toolName}`,
    );
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = rawArgsJson.trim().length === 0 ? {} : JSON.parse(rawArgsJson);
  } catch {
    return failure(
      ERROR_CODES.AI_TOOL_ARGS_INVALID,
      `Invalid JSON arguments for tool ${toolName}`,
    );
  }

  let parsed: unknown;
  try {
    parsed = tool.parseArgs(parsedRaw);
  } catch (err) {
    if (isAppError(err)) {
      return failure(err.code, `Invalid args for ${toolName}`);
    }
    return failure(
      ERROR_CODES.AI_TOOL_ARGS_INVALID,
      `Invalid args for ${toolName}: ${describeError(err)}`,
    );
  }

  try {
    return await tool.handler(parsed, ctx);
  } catch (err) {
    if (isAppError(err)) {
      return failure(err.code, `Tool ${toolName} failed: ${err.code}`);
    }
    return failure(
      ERROR_CODES.AI_TOOL_EXECUTION_FAILED,
      `Tool ${toolName} failed: ${describeError(err)}`,
    );
  }
}

function failure(errorCode: string, message: string): AIToolOutcome {
  const f: AIToolFailure = { errorCode, message };
  return { ok: false, failure: f };
}

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export function assertToolPermitted(
  toolName: string,
  permissions: ReadonlySet<string>,
): AITool {
  const tool = getToolByName(toolName);
  if (!tool) throw new AppError(ERROR_CODES.AI_TOOL_NOT_FOUND);
  if (!userMayUseTool(tool, permissions))
    throw new AppError(ERROR_CODES.AI_TOOL_NOT_PERMITTED);
  return tool;
}
