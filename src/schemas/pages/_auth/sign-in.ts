import z from 'zod';

export const formSchema = z.object({
  email: z
    .string({ error: 'Please enter your email' })
    .min(1, { message: 'Please enter your email' })
    .email({ message: 'Invalid email address' }),
  password: z
    .string({ error: 'Please enter your password' })
    .min(1, { message: 'Please enter your password' })
});

export type SignInFormSchema = z.infer<typeof formSchema>;
