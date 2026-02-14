import { DesktopSidebar } from '@/components/pages/_app/side-bar/desktop-sidebar';
import { MobileSidebar } from '@/components/pages/_app/side-bar/mobile-sidebar';

export function Sidebar() {
  return (
    <>
      <MobileSidebar />
      <DesktopSidebar />
    </>
  );
}
