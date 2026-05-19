import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';

export function OAuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    void navigate({ to: '/sign-in', replace: true });
  }, [navigate]);

  return null;
}
