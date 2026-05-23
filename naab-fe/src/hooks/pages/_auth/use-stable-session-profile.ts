import { useRef } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';

export function useStableSessionProfile() {
  const currentUser = authHooks.useGetCurrentUser().data;
  const nameRef = useRef(currentUser?.name ?? '');
  const emailRef = useRef(currentUser?.email ?? '');

  if (currentUser?.name) {
    nameRef.current = currentUser.name;
  }

  if (currentUser?.email) {
    emailRef.current = currentUser.email;
  }

  return { name: nameRef.current, email: emailRef.current };
}
