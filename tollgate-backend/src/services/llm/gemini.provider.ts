import { GoogleGenAI, Content, ThinkingLevel } from "@google/genai";
import { LLMProvider, LLMToolDeclaration, LLMTurn, ToolResult } from "./types.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class GeminiProvider implements LLMProvider {
  private ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  private model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  initHistory(task: string): unknown[] {
    return [{ role: "user", parts: [{ text: task }] }];
  }

  async generate(input: {
    systemInstruction: string;
    history: unknown[];
    tools: LLMToolDeclaration[];
  }): Promise<LLMTurn> {
    // free tier is rate limited: retry a few times on 429 / 503
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await this.ai.models.generateContent({
          model: this.model,
          contents: input.history as Content[],
          config: {
            systemInstruction: input.systemInstruction,
             thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM, },
            ...(input.tools.length > 0 && { tools: [{ functionDeclarations: input.tools }] }),
          },
        });

        const content = response.candidates?.[0]?.content;
        if (!content) throw new Error("Model returned no content");

        const text = (content.parts ?? [])
          .filter((p) => p.text && !p.thought)
          .map((p) => p.text)
          .join("");

        const toolCalls = (response.functionCalls ?? []).map((c) => ({
          name: c.name ?? "",
          args: (c.args ?? {}) as Record<string, unknown>,
        }));

        const finishReason = response.candidates?.[0]?.finishReason;
        
        if (!text && toolCalls.length === 0) {
          throw new Error(`Empty model reply (finishReason: ${finishReason})`);
        }

        return { text, toolCalls, raw: content };
      } catch (err) {
        const status = (err as { status?: number }).status;
        if ((status === 429 || status === 503) && attempt < 3) {
          await sleep(2000 * 2 ** attempt);
          continue;
        }
        throw err;
      }
    }
  }

  addModelTurn(history: unknown[], turn: LLMTurn) {
    history.push(turn.raw); // keep the model's message exactly as it came back
  }

  addToolResults(history: unknown[], results: ToolResult[]) {
    history.push({
      role: "user",
      parts: results.map((r) => ({ functionResponse: { name: r.name, response: r.response } })),
    });
  }
}