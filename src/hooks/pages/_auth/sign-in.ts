import {
  type SignInFormSchema,
  formSchema
} from '@/schemas/pages/_auth/sign-in';
import { zodResolver } from '@hookform/resolvers/zod';
import { useGoogleLogin } from '@react-oauth/google';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';

export type SignInHook = ReturnType<typeof useSignIn>;

export function useSignIn() {
  const form = useForm<SignInFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const onSubmit = form.handleSubmit((values) => {
    console.log(values);
  });

  const onGoogleLogin = useGoogleLogin({
    onSuccess: (response) => {
      console.log('Google OAuth Success:', response);
      toast.success('Successfully signed in with Google');
    },
    onError: (error) => {
      console.error('Google OAuth Error:', error);
      toast.error('Failed to sign in with Google. Please try again.');
    },
    onNonOAuthError: () => {
      toast.error('Failed to sign in with Google. Please try again.');
    }
  });

  return {
    form,
    onSubmit,
    onGoogleLogin
  };
}
