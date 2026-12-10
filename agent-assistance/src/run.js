import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';

const MODEL = 'gpt-5-mini';
const SYSTEM_PROMPT = 'You are a helpful assistant.';

export async function run(userMessage, conversationHistory) {
  const { text } = await generateText({
    model: openai(MODEL),
    system: SYSTEM_PROMPT,
    prompt: userMessage,
  });

  console.log(text);
}

run('Hello can you hear me?');
