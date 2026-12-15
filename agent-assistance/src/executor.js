import { generateText, stepCountIs, tool } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';
import { buildMessages, buildMockedTools, getSystemPrompt } from './utils.js';

const TOOL_DEFINITIONS = {
  // File tools
  readFile: {
    description: 'Read the contents of a file at the specified path',
    parameters: z.object({
      path: z.string().describe('The path to the file to read'),
    }),
  },
  writeFile: {
    description: 'Write content to a file at the specified path',
    parameters: z.object({
      path: z.string().describe('The path to the file to write'),
      content: z.string().describe('The content to write to the file'),
    }),
  },
  listFiles: {
    description: 'List all files in a directory',
    parameters: z.object({
      path: z.string().describe('The directory path to list files from'),
    }),
  },
  deleteFile: {
    description: 'Delete a file at the specified path',
    parameters: z.object({
      path: z.string().describe('The path to the file to delete'),
    }),
  },

  runCommand: {
    description: 'Execute a shell command and return its output',
    parameters: z.object({
      command: z.string().describe('The shell command to execute'),
    }),
  },
};

export async function singleTurnWithMocks(data) {
  const messages = buildMessages(data);

  const tools = {};

  for (const toolName of data.tools) {
    const def = TOOL_DEFINITIONS[toolName];
    if (def) {
      tools[toolName] = tool({
        description: def.description,
        inputSchema: def.parameters,
      });
    }
  }

  const result = await generateText({
    model: openai(data.config?.model ?? 'gpt-4o-mini'),
    instructions: getSystemPrompt(data),
    messages,
    tools,
    stopWhen: stepCountIs(1),
    temperature: data.config?.temperature ?? undefined,
  });

  // Extract tool calls from the result
  const toolCalls = (result.toolCalls ?? []).map((tc) => ({
    toolName: tc.toolName,
    args: 'args' in tc ? tc.args : {},
  }));

  const toolNames = toolCalls.map((tc) => tc.toolName);

  return {
    toolCalls,
    toolNames,
    selectedAny: toolNames.length > 0,
  };
}
