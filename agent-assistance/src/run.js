import { openai } from '@ai-sdk/openai';
import { generateText, stepCountIs } from 'ai';
import { tools } from './tool.js';
import { registerAiSdkTelemetry, Laminar } from '@lmnr-ai/lmnr';

const MODEL = 'gpt-5-mini';
const SYSTEM_PROMPT = 'You are a helpful assistant.';

Laminar.initialize({
  projectApiKey: process.env.LMNR_PROJECT_API_KEY,
});
registerAiSdkTelemetry();

export async function run(userMessage, conversationHistory = []) {
  const { text } = await generateText({
    model: openai(MODEL),
    system: SYSTEM_PROMPT,
    messages: [...conversationHistory, { role: 'user', content: userMessage }],
    tools,
    stopWhen: stepCountIs(5),
    experimental_telemetry: {
      isEnabled: true,
    },
  });

  console.log(text);
}

run(process.argv.slice(2).join(' ')).then(() => Laminar.shutdown());
