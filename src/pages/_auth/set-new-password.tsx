import { SetNewPassword } from '@/components/pages/_auth/set-new-password/set-new-password';
import { useSetNewPassword } from '@/hooks/pages/_auth/set-new-password';

export function SetNewPasswordPage() {
  const setNewPassword = useSetNewPassword();

  return <SetNewPassword setNewPassword={setNewPassword} />;
}
