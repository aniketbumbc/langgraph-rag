import { tool } from 'ai';
import { z } from 'zod';

const TIME_ZONE = 'Asia/Kolkata';

export const dateTimeTool = tool({
  description:
    'Returns the current date and time. Uses IST (Asia/Kolkata) unless a time zone is given.',
  inputSchema: z.object({
    timeZone: z
      .string()
      .optional()
      .describe('IANA time zone, e.g. "Europe/London". Defaults to Asia/Kolkata.'),
  }),
  outputSchema: z.object({
    dateTime: z
      .string()
      .describe('Readable date and time, e.g. "Sunday, 13 December 2026 at 3:45 pm".'),
    iso: z.string().describe('Exact current time in ISO 8601 format (UTC).'),
    timeZone: z.string().describe('The time zone used for dateTime.'),
  }),
  execute: async ({ timeZone = TIME_ZONE } = {}) => {
    const now = new Date();
    const dateTime = now.toLocaleString('en-IN', {
      timeZone,
      dateStyle: 'full',
      timeStyle: 'short',
    });
    return { dateTime, iso: now.toISOString(), timeZone };
  },
});

export const tools = { 'date-time': dateTimeTool };
