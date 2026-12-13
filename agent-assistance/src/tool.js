import { tool } from 'ai';
import { z } from 'zod';

const TIME_ZONE = 'Asia/Kolkata';

export const dateTimeTool = tool({
  description: 'Returns the current date and time in IST (Asia/Kolkata).',
  inputSchema: z.object({}),
  outputSchema: z.object({
    dateTime: z
      .string()
      .describe('Readable date and time in IST, e.g. "Sunday, 13 December 2026 at 3:45 pm".'),
    iso: z.string().describe('Exact current time in ISO 8601 format (UTC).'),
    timeZone: z.string().describe('The time zone used for dateTime.'),
  }),
  execute: async () => {
    const now = new Date();
    const dateTime = now.toLocaleString('en-IN', {
      timeZone: TIME_ZONE,
      dateStyle: 'full',
      timeStyle: 'short',
    });
    return { dateTime, iso: now.toISOString(), timeZone: TIME_ZONE };
  },
});

export const tools = { 'date-time': dateTimeTool };
