import { LLMProvider } from "./types";
import { GeminiProvider } from "./gemini.provider";

let instance: LLMProvider | null = null;
export const getLLM = (): LLMProvider => (instance ??= new GeminiProvider());