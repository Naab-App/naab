import { z } from 'zod';

export const reservationsSearchSchema = z.object({
  dentistId: z.string().uuid().optional()
});

export type ReservationsSearch = z.infer<typeof reservationsSearchSchema>;

