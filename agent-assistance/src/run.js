import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { tools } from './tool.js';
import { runTool } from './runTool.js';
import { registerAiSdkTelemetry, Laminar } from '@lmnr-ai/lmnr';

const MODEL = 'gpt-5-mini';
const SYSTEM_PROMPT = 'You are a helpful assistant.';

Laminar.initialize({
  projectApiKey: process.env.LMNR_PROJECT_API_KEY,
});
registerAiSdkTelemetry();

export async function run(userMessage, conversationHistory) {
  const { text, toolCalls } = await generateText({
    model: openai(MODEL),
    system: SYSTEM_PROMPT,
    prompt: userMessage,
    tools,
    experimental_telemetry: {
      isEnabled: true,
    },
  });

  console.log(text);

  if (toolCalls) {
    for (const toolCall of toolCalls) {
      const result = await runTool(toolCall.toolName, toolCall.args);
      console.log(result);
    }
  }
}

run(process.argv.slice(2).join(' ')).then(() => Laminar.shutdown());
