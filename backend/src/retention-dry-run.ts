import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { planRetention } from './retention-plan';

// Reads an explicitly supplied offline fixture on stdin. No SDK, credentials or remote access.
const input = z.object({ now: z.number().finite(), candidates: z.array(z.object({
  reportId: z.string().min(1), createdAt: z.number().finite(), deleteAfter: z.number().finite(),
  deletionState: z.string(), uploadId: z.string().nullable(), photoAvailable: z.boolean(), cleanupPending: z.boolean(),
}).strict()) }).strict().parse(JSON.parse(readFileSync(0, 'utf8')));
process.stdout.write(JSON.stringify({ dryRun: true, plan: planRetention(input.candidates, input.now) }, null, 2) + '\n');
