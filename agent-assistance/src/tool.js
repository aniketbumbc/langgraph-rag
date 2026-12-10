import { tool } from 'ai';
import { z } from 'zod';

export const dateTimeTool = tool({
  description: 'Returns the current date and time in IST (Asia/Kolkata).',
  inputSchema: z.object({}),
  outputSchema: z.object({
    dateTime: z.string().describe('The current date and time in IST.'),
  }),
  execute: async () => {
    const dateTime = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    });
    return { dateTime };
  },
});

export const tools = { 'date-time': dateTimeTool };
