import z from 'zod';

export const formSchema = z.object({
  clinicName: z
    .string({ error: 'Please enter the clinic name' })
    .min(1, { message: 'Please enter the clinic name' })
    .min(3, { message: 'Clinic name must be at least 3 characters' })
    .max(50, { message: 'Clinic name must be at most 50 characters' })
});

export type CreateClinicFormSchema = z.infer<typeof formSchema>;
