import { tool } from 'ai';
import { z } from 'zod';
const SYSTEM_PROMPT = 'You are a helpful assistant.';

/**
 * Build mocked tools from data config.
 * Each tool returns its configured mockReturn value.
 */
export const buildMockedTools = (mockTools) => {
  const tools = {};

  for (const [name, config] of Object.entries(mockTools)) {
    // Build parameter schema dynamically
    const paramSchema = {};
    for (const paramName of Object.keys(config.parameters)) {
      paramSchema[paramName] = z.string();
    }

    tools[name] = tool({
      description: config.description,
      inputSchema: z.object(paramSchema),
      execute: async () => config.mockReturn,
    });
  }

  return tools;
};

/**
 * System prompt for eval data (AI SDK v7 takes it via `instructions`)
 */
export const getSystemPrompt = (data) => data.systemPrompt ?? SYSTEM_PROMPT;

/**
 * Build message array from eval data (no system message)
 */
export const buildMessages = (data) => {
  return [{ role: 'user', content: data.prompt }];
};
