import z from 'zod';

export const formSchema = z.object({
  clinicId: z
    .string({ error: 'Please select a clinic' })
    .min(1, { message: 'Please select a clinic' })
});

export type SelectClinicFormSchema = z.infer<typeof formSchema>;
