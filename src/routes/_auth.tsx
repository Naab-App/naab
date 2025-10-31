import { Outlet, createFileRoute } from '@tanstack/react-router';
import { Languages, Moon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import useAuth from '@/hooks/_auth';

export const Route = createFileRoute('/_auth')({
  component: RouteComponent
});

function RouteComponent() {
  const auth = useAuth();

  return (
    <main className="flex justify-center items-center min-h-dvh">
      <div className="absolute top-3 start-3 flex gap-x-2">
        <Button
          variant="ghost"
          size="equal"
          onClick={auth.toggleLanguage}
          prefixIcon={
            <Languages className="size-5 transition-colors duration-200 text-text-secondary group-hover:text-text-primary/70" />
          }
        />
        <Button
          variant="ghost"
          size="equal"
          onClick={auth.toggleTheme}
          prefixIcon={
            <Moon className="size-5 transition-colors duration-200 text-text-secondary group-hover:text-text-primary/70" />
          }
        />
      </div>
      <Outlet />
    </main>
  );
}
