import { dateTimeTool } from './tool.js';
import { tools } from './tool.js';

export async function runTool(toolName, args) {
  const execute = tools[toolName]?.execute;

  if (!execute) {
    console.error(`Tool "${toolName}" does not have an execute function.`);
    return;
  }
  const result = await execute(args, {
    toolCallId: '',
    messages: [],
  });
  return result;
}
