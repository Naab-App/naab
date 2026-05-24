import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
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
  const searchLabel = t('common.dataTable.search');

  return (
    <Drawer open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DrawerContent
        className="p-0"
        accessibilityTitle={searchLabel}
        accessibilityDescription={t(
          'common.drawerAccessibility.searchDescription'
        )}
      >
        <form className="flex flex-col" onSubmit={props.onSubmit}>
          <Input
            ref={props.inputRef}
            value={props.inputValue}
            onChange={props.onInputChange}
            onKeyDown={props.onKeyDown}
            variant="ghost"
            size="3xl"
            prefixIcon={
              <MagnifyingGlassIcon
                className="size-5 text-text-secondary"
                weight="regular"
              />
            }
            placeholder={props.placeholder}
          />
          <DrawerFooter>
            <Button type="submit" variant="primary" size="lg" layout="full">
              {searchLabel}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
