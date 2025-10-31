import z from 'zod';

export const formSchema = z.object({
  firstName: z
    .string({ error: 'Please enter your first name' })
    .min(1, { message: 'Please enter your first name' }),
  lastName: z
    .string({ error: 'Please enter your last name' })
    .min(1, { message: 'Please enter your last name' }),
  email: z
    .string({ error: 'Please enter your email' })
    .min(1, { message: 'Please enter your email' })
    .email({ message: 'Invalid email address' }),
  password: z
    .string({ error: 'Please enter your password' })
    .min(1, { message: 'Please enter your password' })
});

export type SignUpFormSchema = z.infer<typeof formSchema>;
