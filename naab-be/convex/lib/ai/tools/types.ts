import type { ActionCtx } from "../../../_generated/server";
import type { Id } from "../../../_generated/dataModel";
import type { PermissionString } from "../../rbac/constants";
import type { ChatToolDefinition } from "../provider";

/** Side-effect classification used to choose the confirmation policy. */
export type AIToolSide = "read" | "write" | "destructive";

/** Result returned by a tool handler on success. */
export interface AIToolResult {
  /** JSON-serializable result returned to the LLM as tool output. */
  data: unknown;
  /** Optional short, human-readable summary stored in the action log. */
  summary?: string;
  /** Optional entity reference for audit log. */
  entityType?: string;
  entityId?: string;
}

/** Result returned by a tool handler when execution fails predictably. */
export interface AIToolFailure {
  errorCode: string;
  message: string;
}

export type AIToolOutcome =
  | { ok: true; result: AIToolResult }
  | { ok: false; failure: AIToolFailure };

export interface AIToolContext {
  /** Convex action context the tool can use to invoke runQuery / runMutation. */
  ctx: ActionCtx;
  /** Authenticated user id (forwarded so tools can attribute actions). */
  userId: Id<"users">;
  /** The active clinic id (already resolved server-side). */
  clinicId: Id<"clinics">;
  /** Permission set granted to the calling user inside this clinic. */
  permissions: ReadonlySet<string>;
  /** Locale of the calling user, used by tools that produce text. */
  locale: "en" | "ar";
}

export interface AITool {
  name: string;
  description: string;
  side: AIToolSide;
  /**
   * The tool is hidden from the LLM unless the user has at least one of these
   * permissions. We re-check on the server before executing.
   */
  requiredAnyPermission: readonly PermissionString[];
  /** JSON schema for the tool's argument object. */
  parameters: Record<string, unknown>;
  /** Parse the raw LLM-emitted args into a strongly typed object. */
  parseArgs(raw: unknown): unknown;
  /** Execute the tool with parsed args. */
  handler(
    parsedArgs: unknown,
    ctx: AIToolContext,
  ): Promise<AIToolOutcome>;
}

export function toChatToolDefinition(tool: AITool): ChatToolDefinition {
  return {
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
  };
}
