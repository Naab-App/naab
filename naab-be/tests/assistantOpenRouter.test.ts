import { describe, expect, it } from "vitest";
import {
  prepareAssistantContextStep,
  stripReasoningFromAssistantContext,
} from "../convex/model/assistantOpenRouter";

describe("stripReasoningFromAssistantContext", () => {
  it("removes top-level reasoning fields from assistant tool-call messages", () => {
    const messages = stripReasoningFromAssistantContext([
      {
        role: "assistant",
        content: "",
        reasoning: "internal chain of thought",
        reasoning_details: [{ type: "reasoning.text", text: "detail" }],
      } as never,
    ]);

    expect(messages[0]).toEqual({
      role: "assistant",
      content: "",
    });
  });

  it("removes reasoning_details from tool-call part providerOptions", () => {
    const messages = stripReasoningFromAssistantContext([
      {
        role: "assistant",
        content: [
          {
            type: "tool-call",
            toolCallId: "call_1",
            toolName: "searchPatients",
            input: { limit: 100 },
            providerOptions: {
              openrouter: {
                reasoning_details: [{ type: "reasoning.text", text: "plan" }],
              },
            },
          },
        ],
      } as never,
    ]);

    const content = messages[0]?.content;
    expect(Array.isArray(content)).toBe(true);
    if (!Array.isArray(content)) {
      return;
    }

    expect(content[0]).toMatchObject({
      type: "tool-call",
      toolCallId: "call_1",
      toolName: "searchPatients",
    });
    expect(content[0]).not.toHaveProperty("providerOptions");
  });

  it("removes reasoning content parts and openrouter provider metadata", () => {
    const messages = stripReasoningFromAssistantContext([
      {
        role: "assistant",
        content: [
          { type: "reasoning", text: "thinking" },
          { type: "text", text: "answer" },
        ],
        providerOptions: {
          openrouter: {
            reasoning: { effort: "xhigh" },
            reasoning_details: [{ type: "reasoning.text" }],
          },
        },
        providerMetadata: {
          openrouter: {
            reasoning_details: [{ type: "reasoning.text" }],
          },
        },
      } as never,
    ]);

    expect(messages[0]).toMatchObject({
      role: "assistant",
      content: [{ type: "text", text: "answer" }],
    });
    expect(messages[0]).not.toHaveProperty("providerMetadata");
  });
});

describe("prepareAssistantContextStep", () => {
  it("returns stripped messages for each tool step", () => {
    const result = prepareAssistantContextStep({
      messages: [
        {
          role: "assistant",
          content: "",
          reasoning: "step one",
          reasoning_details: [],
        } as never,
        {
          role: "tool",
          content: [
            {
              type: "tool-result",
              toolCallId: "call_1",
              toolName: "searchPatients",
              output: { type: "text", value: "ok" },
            },
          ],
        },
      ],
    });

    expect(result.messages[0]).toEqual({
      role: "assistant",
      content: "",
    });
    expect(result.messages[1]?.role).toBe("tool");
  });
});
