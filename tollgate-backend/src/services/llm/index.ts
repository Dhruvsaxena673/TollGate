import { LLMProvider } from "./types.js";
import { GeminiProvider } from "./gemini.provider.js";

let instance: LLMProvider | null = null;
export const getLLM = (): LLMProvider => (instance ??= new GeminiProvider());