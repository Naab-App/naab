import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';

interface MobileSearchDrawerProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  inputValue: string;
  onInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  placeholder: string;
}

export function MobileSearchDrawer(props: MobileSearchDrawerProps) {
  const { t } = useTranslation();

  return (
    <Drawer open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DrawerContent side="bottom" showCloseButton={false} className="p-0">
        <form className="grid grid-cols-1" onSubmit={props.onSubmit}>
          <Input
            ref={props.inputRef}
            value={props.inputValue}
            onChange={props.onInputChange}
            onKeyDown={props.onKeyDown}
            autoFocus
            variant="ghost"
            size="3xl"
            prefixIcon={
              <MagnifyingGlassIcon
                className="size-5 text-text-secondary"
                weight="regular"
              />
            }
            placeholder={props.placeholder}
            className="min-w-0 flex-1"
          />
          <div className="p-4 pt-2">
            <Button type="submit" variant="primary" size="lg" layout="full">
              {t('common.dataTable.search')}
            </Button>
          </div>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
