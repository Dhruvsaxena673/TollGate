export interface LLMToolDeclaration {
  name: string;
  description: string;
  parametersJsonSchema: Record<string, unknown>;
}
export interface LLMToolCall { name: string; args: Record<string, unknown>; }
export interface ToolResult { name: string; response: Record<string, unknown>; }
// tool calls from one model turn that are still waiting to be handled
export interface PendingState { calls: LLMToolCall[]; results: ToolResult[]; }
export interface LLMTurn { text: string; toolCalls: LLMToolCall[]; raw: unknown; }

export interface LLMProvider {
  initHistory(task: string): unknown[];
  generate(input: {
    systemInstruction: string;
    history: unknown[];
    tools: LLMToolDeclaration[];
  }): Promise<LLMTurn>;
  addModelTurn(history: unknown[], turn: LLMTurn): void;
  addToolResults(history: unknown[], results: ToolResult[]): void;
}