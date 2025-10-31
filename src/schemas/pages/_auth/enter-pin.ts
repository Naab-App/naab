import z from 'zod';

export const formSchema = z.object({
  pin: z
    .string({ error: 'Please enter your PIN' })
    .length(4, { message: 'PIN must be 4 digits' })
    .regex(/^[0-9]+$/, { message: 'PIN must be numeric' })
});

export type EnterPinFormSchema = z.infer<typeof formSchema>;
